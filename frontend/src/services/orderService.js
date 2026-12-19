import api, { safeApiErrorMessage } from './api.js';
import { AuthServiceError, isAuthApiConfigured } from './authService.js';

function unwrap(body) { return body?.data ?? body; }
function normalizeError(error) {
  if (error instanceof AuthServiceError) return error;
  const status = Number(error?.response?.status) || 0;
  if (status === 401 || status === 403 || status === 404) return new AuthServiceError('This order could not be found in your account.', 'ORDER_NOT_AVAILABLE', status);
  if (!status) return new AuthServiceError('We could not reach order services. Please try again later.', 'ORDER_NETWORK_ERROR');
  return new AuthServiceError(safeApiErrorMessage(error, 'We could not complete that order request.'), 'ORDER_REQUEST_FAILED', status);
}
async function request(method, url, data, params) {
  if (!isAuthApiConfigured) throw new AuthServiceError('Order services are not connected yet. No order information was loaded.', 'API_UNAVAILABLE');
  try { const response = await api.request({ method, url, ...(data ? { data } : {}), ...(params ? { params } : {}) }); return response.data; }
  catch (error) { throw normalizeError(error); }
}

// Customer-scoped routes rely on the backend session and ownership checks. They are an
// integration contract because this workspace does not include the backend implementation.
export const orderService = {
  async list({ page = 1, limit = 10, status, search, sort = 'newest' } = {}) {
    const result = unwrap(await request('get', '/customers/me/orders', undefined, { page, limit, ...(status && status !== 'all' ? { status } : {}), ...(search ? { search } : {}), sort }));
    const orders = Array.isArray(result) ? result : result?.orders;
    if (!Array.isArray(orders)) throw new AuthServiceError('Order services returned an invalid order list.', 'INVALID_ORDER_RESPONSE');
    return { orders, pagination: result?.pagination ?? { page, limit, total: orders.length, total_pages: 1 } };
  },
  async get(orderId) {
    const result = unwrap(await request('get', `/customers/me/orders/${encodeURIComponent(orderId)}`));
    const order = result?.order ?? result;
    if (!order || String(order.order_id) !== String(orderId)) throw new AuthServiceError('This order could not be found in your account.', 'ORDER_NOT_AVAILABLE', 404);
    return order;
  },
  async tracking(orderId) {
    const result = unwrap(await request('get', `/customers/me/orders/${encodeURIComponent(orderId)}/tracking`));
    return { delivery: result?.delivery ?? result?.order?.delivery ?? null, events: Array.isArray(result?.events) ? result.events : Array.isArray(result?.tracking_events) ? result.tracking_events : [] };
  },
  async cancel(orderId, { reason, details }) {
    const result = unwrap(await request('post', `/customers/me/orders/${encodeURIComponent(orderId)}/cancel`, { reason, ...(details ? { details } : {}) }));
    return result?.order ?? result;
  },
};
