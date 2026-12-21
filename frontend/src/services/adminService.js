import api, { safeApiErrorMessage } from './api.js';
import { AuthServiceError } from './authService.js';

const isAdminApiConfigured = Boolean(import.meta.env.VITE_API_BASE_URL?.trim());
function unwrap(body) { return body?.data ?? body; }
function normalizeError(error) {
  if (error instanceof AuthServiceError) return error;
  const status = Number(error?.response?.status) || 0;
  if (status === 401 || status === 403) return new AuthServiceError('Administrator access could not be verified for this request.', 'ADMIN_UNAUTHORIZED', status);
  if (status === 404) return new AuthServiceError('The requested administration resource is unavailable.', 'ADMIN_RESOURCE_NOT_FOUND', status);
  if (!status) return new AuthServiceError('Administration services could not be reached. No changes were made.', 'ADMIN_NETWORK_ERROR');
  return new AuthServiceError(safeApiErrorMessage(error, 'The administration request could not be completed.'), 'ADMIN_REQUEST_FAILED', status);
}
async function request(method, url, data, params) {
  if (!isAdminApiConfigured) throw new AuthServiceError('Administration services are not configured. No changes were made.', 'ADMIN_API_UNAVAILABLE');
  try { const response = await api.request({ method, url, ...(data !== undefined ? { data } : {}), ...(params ? { params } : {}) }); return unwrap(response.data); }
  catch (error) { throw normalizeError(error); }
}

export const adminService = {
  isConfigured: isAdminApiConfigured,
  async getSession() { const result = await request('get', '/admin/auth/session'); return result?.admin ?? result?.administrator ?? null; },
  async login(credentials) { const result = await request('post', '/admin/auth/login', credentials); return result?.admin ?? result?.administrator ?? null; },
  logout() { return request('post', '/admin/auth/logout'); },
  dashboard(params) { return request('get', '/admin/dashboard', undefined, params); },
  list(resource, params) { return request('get', `/admin/${encodeURIComponent(resource)}`, undefined, params); },
  get(resource, id) { return request('get', `/admin/${encodeURIComponent(resource)}/${encodeURIComponent(id)}`); },
  create(resource, payload) { return request('post', `/admin/${encodeURIComponent(resource)}`, payload); },
  update(resource, id, payload) { return request('patch', `/admin/${encodeURIComponent(resource)}/${encodeURIComponent(id)}`, payload); },
  updateOrderStatus(orderId, payload) { return request('patch', `/admin/orders/${encodeURIComponent(orderId)}/status`, payload); },
  orderHistory(orderId) { return request('get', `/admin/orders/${encodeURIComponent(orderId)}/history`); },
  perform(resource, id, action, payload = {}) { return request('post', `/admin/${encodeURIComponent(resource)}/${encodeURIComponent(id)}/${encodeURIComponent(action)}`, payload); },
  async exportResource(resource, params) {
    if (!isAdminApiConfigured) throw new AuthServiceError('Administration services are not configured. No report was exported.', 'ADMIN_API_UNAVAILABLE');
    try { return await api.get(`/admin/${encodeURIComponent(resource)}/export`, { params, responseType: 'blob' }); }
    catch (error) { throw normalizeError(error); }
  },
};
