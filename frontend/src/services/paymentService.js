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

export const paymentService = {
  async getAvailableMethods() {
    const result = await request('get', '/payments/methods');
    return result?.methods ?? result?.data?.methods ?? [];
  },

  async getOrderPayment(orderNumber) {
    const body = await request('get', `/payments/order/${encodeURIComponent(orderNumber)}`);
    const result = body?.data ?? body;
    const order = result?.order;
    if (!order?.order_id || !Number.isFinite(Number(order.total_amount))) throw new CheckoutServiceError('The server did not return a valid order amount for payment.', 'ORDER_AMOUNT_UNAVAILABLE');
    return { order, payment: result.payment ?? null };
  },

  async initiatePayment(_orderNumber, { provider, phone, orderId }) {
    if (provider !== 'mpesa' || !orderId) throw new CheckoutServiceError('M-PESA payment details are unavailable for this order.', 'PAYMENT_DETAILS_INVALID');
    const result = await request('post', '/payments/mpesa/stk-push', { orderId, phoneNumber: phone });
    const data = result?.data ?? result;
    return { order: data.order, payment: data.payment, instructions: data.instructions ?? '' };
  },

  async getPaymentStatus(paymentId) {
    const result = await request('get', `/payments/${encodeURIComponent(paymentId)}`);
    return result?.data ?? result;
  },

  async retryPayment(orderNumber, details) {
    return this.initiatePayment(orderNumber, details);
  },

  async verifyProviderReturn(orderNumber, provider, returnParameters) {
    // The backend must verify provider references and perform PayPal capture here.
    // Repeated returns must be idempotent by provider transaction reference server-side.
    return request('post', `/orders/${encodeURIComponent(orderNumber)}/payment-return`, { provider, return_parameters: returnParameters });
  },
};
