import api, { safeApiErrorMessage } from './api.js';

export const isCheckoutApiConfigured = Boolean(import.meta.env.VITE_API_BASE_URL?.trim());

export class CheckoutServiceError extends Error {
  constructor(message, code = 'CHECKOUT_REQUEST_FAILED', status = 0) {
    super(message);
    this.name = 'CheckoutServiceError';
    this.code = code;
    this.status = status;
  }
}

const unavailable = 'Checkout services are not connected yet. Your order has not been submitted.';
function requireApi() {
  if (!isCheckoutApiConfigured) throw new CheckoutServiceError(unavailable, 'API_UNAVAILABLE');
}
function normalizeError(error) {
  if (error instanceof CheckoutServiceError) return error;
  const status = Number(error?.response?.status) || 0;
  if (!status) return new CheckoutServiceError('We could not reach checkout services. Please try again later.', 'NETWORK_ERROR');
  return new CheckoutServiceError(safeApiErrorMessage(error, 'We could not complete that checkout request.'), 'CHECKOUT_REQUEST_FAILED', status);
}
async function request(method, url, data, params) {
  requireApi();
  try {
    const response = await api.request({ method, url, ...(data ? { data } : {}), ...(params ? { params } : {}) });
    return response.data;
  } catch (error) { throw normalizeError(error); }
}

export const checkoutService = {
  async getDeliveryOptions({ county, town }) {
    const result = await request('get', '/delivery-zones', undefined, { county, town });
    const zones = result?.data?.zones ?? result?.zones ?? [];
    const options = zones.map((zone) => ({ ...zone, delivery_option_id: zone.delivery_zone_id, delivery_method: zone.zone_name, name: zone.zone_name, is_active: zone.is_active, is_available: zone.is_active, fee: zone.delivery_fee }));
    return { zone: options[0] ?? null, options };
  },
  async getSummary(deliveryZoneId) {
    const result = await request('get', '/checkout/summary', undefined, deliveryZoneId ? { delivery_zone_id: deliveryZoneId } : undefined);
    return result?.data ?? result;
  },
  async validatePromotion({ code, items, subtotal }) {
    return request('post', '/promotions/validate', { code, items, subtotal });
  },
  async createOrder(payload) {
    const result = await request('post', '/checkout', payload);
    const order = result?.order ?? result?.data?.order ?? result?.data ?? result;
    if (!order?.order_number || !order?.order_id) throw new CheckoutServiceError('Checkout services did not return a confirmed order reference. No confirmation is available yet.', 'ORDER_NOT_CONFIRMED');
    return order;
  },
  async getOrderConfirmation(orderNumber) {
    const result = await request('get', `/orders/${encodeURIComponent(orderNumber)}/confirmation`);
    const order = result?.order ?? result?.data?.order ?? result?.data ?? result;
    if (!order?.order_number || order.order_number !== orderNumber || !order?.order_id) throw new CheckoutServiceError('We could not confirm this order with customer services.', 'ORDER_NOT_CONFIRMED');
    return order;
  },
};
