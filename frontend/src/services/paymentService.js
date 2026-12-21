import api, { safeApiErrorMessage } from './api.js';
import { CheckoutServiceError, isCheckoutApiConfigured } from './checkoutService.js';

export const isPaymentApiConfigured = import.meta.env.VITE_PAYMENT_API_ENABLED === 'true' && isCheckoutApiConfigured;
const requestError = (error) => {
  if (error instanceof CheckoutServiceError) return error;
  const status = Number(error?.response?.status) || 0;
  if (!status) return new CheckoutServiceError('Payment services could not be reached. Your payment status has not changed.', 'PAYMENT_NETWORK_ERROR');
  return new CheckoutServiceError(safeApiErrorMessage(error, 'Payment services could not complete that request.'), 'PAYMENT_REQUEST_FAILED', status);
};

async function request(method, url, data, headers) {
  if (!isPaymentApiConfigured) throw new CheckoutServiceError('Secure payment services are not connected. No payment was initiated.', 'PAYMENT_API_UNAVAILABLE');
  try {
    const response = await api.request({ method, url, ...(data ? { data } : {}), ...(headers ? { headers } : {}) });
    return response.data;
  } catch (error) { throw requestError(error); }
}

function unwrap(body, orderNumber) {
  const data = body?.data ?? body;
  const order = data?.order ?? body?.order ?? (data?.order_number ? data : null);
  const payment = data?.payment ?? body?.payment ?? order?.payment ?? order?.latest_payment ?? null;
  if (order && order.order_number && order.order_number !== orderNumber) throw new CheckoutServiceError('Payment details do not match this order reference.', 'ORDER_REFERENCE_MISMATCH');
  return { order, payment, methods: data?.methods ?? body?.methods ?? [] };
}

function idempotencyKey() {
  return globalThis.crypto?.randomUUID?.() ?? `hob-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export const paymentService = {
  async getAvailableMethods() {
    const result = await request('get', '/payments/methods');
    return result?.methods ?? result?.data?.methods ?? [];
  },

  async getOrderPayment(orderNumber) {
    const result = unwrap(await request('get', `/orders/${encodeURIComponent(orderNumber)}/payment`), orderNumber);
    if (!result.order?.order_id || !Number.isFinite(Number(result.order.total_amount))) {
      throw new CheckoutServiceError('The server did not return a valid order amount for payment.', 'ORDER_AMOUNT_UNAVAILABLE');
    }
    return result;
  },

  async initiatePayment(orderNumber, { provider, phone }) {
    const result = await request('post', `/orders/${encodeURIComponent(orderNumber)}/payments`, { provider, ...(phone ? { phone } : {}) }, { 'Idempotency-Key': idempotencyKey() });
    return {
      ...unwrap(result, orderNumber),
      redirectUrl: result?.redirect_url ?? result?.checkout_url ?? result?.data?.redirect_url ?? result?.data?.checkout_url ?? null,
      instructions: result?.instructions ?? result?.data?.instructions ?? '',
    };
  },

  async getPaymentStatus(orderNumber) {
    return unwrap(await request('get', `/orders/${encodeURIComponent(orderNumber)}/payment-status`), orderNumber);
  },

  async retryPayment(orderNumber, { paymentId, provider, phone }) {
    const result = await request('post', `/orders/${encodeURIComponent(orderNumber)}/payments/retry`, { payment_id: paymentId, provider, ...(phone ? { phone } : {}) }, { 'Idempotency-Key': idempotencyKey() });
    return unwrap(result, orderNumber);
  },

  async verifyProviderReturn(orderNumber, provider, returnParameters) {
    // The backend must verify provider references and perform PayPal capture here.
    // Repeated returns must be idempotent by provider transaction reference server-side.
    return request('post', `/orders/${encodeURIComponent(orderNumber)}/payment-return`, { provider, return_parameters: returnParameters });
  },
};
