import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
  timeout: 15000,
});

api.interceptors.response.use((response) => response, (error) => {
  const requestPath = String(error?.config?.url ?? '');
  if (Number(error?.response?.status) === 401 && typeof window !== 'undefined' && !requestPath.includes('/auth/session')) {
    const adminRequest = requestPath.includes('/admin/');
    window.dispatchEvent(new Event(adminRequest ? 'house-of-bore:admin-session-expired' : 'house-of-bore:customer-session-expired'));
  }
  return Promise.reject(error);
});

api.interceptors.response.use((response) => response, (error) => {
  const requestPath = String(error?.config?.url ?? '');
  if (Number(error?.response?.status) === 401 && typeof window !== 'undefined' && !requestPath.includes('/auth/session')) {
    const adminRequest = requestPath.includes('/admin/');
    window.dispatchEvent(new Event(adminRequest ? 'house-of-bore:admin-session-expired' : 'house-of-bore:customer-session-expired'));
  }
  return Promise.reject(error);
});

const internalErrorPattern = /(\bselect\b.{0,80}\bfrom\b|\binsert into\b|\bupdate\b.{0,80}\bset\b|\bdelete from\b|\bsql(?:ite|state| error)\b|stack trace|traceback|password_hash|private key|api[_ -]?key|authorization:|node_modules| at [\w.]+ \()/i;
export function safeApiErrorMessage(error, fallback) {
  const status = Number(error?.response?.status) || 0;
  const message = error?.response?.data?.message;
  if (!status || status >= 500 || typeof message !== 'string' || !message.trim() || internalErrorPattern.test(message)) return fallback;
  return message.trim().slice(0, 300);
}
export const isApiRequestCancelled = (error) => error?.code === 'ERR_CANCELED' || error?.name === 'CanceledError';

export default api;
