import api, { safeApiErrorMessage } from './api.js';

export const isAuthApiConfigured = Boolean(import.meta.env.VITE_API_BASE_URL?.trim());

export class AuthServiceError extends Error {
  constructor(message, code = 'AUTH_REQUEST_FAILED', status = 0, fieldErrors = {}) {
    super(message);
    this.name = 'AuthServiceError';
    this.code = code;
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

const unavailableMessage = 'Customer account services are not connected yet. Your information has not been submitted.';

function requireApi() {
  if (!isAuthApiConfigured) throw new AuthServiceError(unavailableMessage, 'API_UNAVAILABLE');
}

function normalizeError(error) {
  if (error instanceof AuthServiceError) return error;
  const status = Number(error?.response?.status) || 0;
  const body = error?.response?.data;
  const fieldList = body?.error?.details?.fields;
  const fieldErrors = Array.isArray(fieldList)
    ? Object.fromEntries(fieldList.map((item) => [item.field, item.message]))
    : body?.errors && typeof body.errors === 'object' ? body.errors : {};
  if (status === 401 || status === 403) return new AuthServiceError('The details could not be verified. Please check them and try again.', 'UNAUTHORIZED', status, fieldErrors);
  if (status === 409) return new AuthServiceError(safeApiErrorMessage(error, 'An account already exists with those details.'), 'CONFLICT', status, fieldErrors);
  if (!status) return new AuthServiceError('We could not reach customer account services. Please try again later.', 'NETWORK_ERROR');
  return new AuthServiceError(safeApiErrorMessage(error, 'We could not complete that request. Please try again.'), 'AUTH_REQUEST_FAILED', status, fieldErrors);
}

async function request(method, path, data) {
  requireApi();
  try {
    const response = await api.request({ method, url: path, ...(data ? { data } : {}) });
    return response.data;
  } catch (error) {
    throw normalizeError(error);
  }
}

export const authService = {
  async restoreSession() {
    requireApi();
    try {
      const response = await api.get('/auth/session');
      return response.data?.customer ?? response.data?.data?.customer ?? response.data?.data ?? null;
    } catch (error) {
      if ([401, 403].includes(error?.response?.status)) return null;
      throw normalizeError(error);
    }
  },
  async login({ email, password }) {
    const data = await request('post', '/auth/login', { email, password });
    return data?.customer ?? data?.data?.customer ?? data?.data ?? null;
  },
  async register({ first_name, last_name, email, phone, password, confirm_password }) {
    return request('post', '/auth/register', { first_name, last_name, email, phone, password, confirm_password });
  },
  async logout() {
    return request('post', '/auth/logout');
  },
  async requestPasswordReset(email) {
    return request('post', '/auth/password/forgot', { email });
  },
  async resetPassword({ token, new_password, confirm_password }) { return request('post', '/auth/password/reset', { token, new_password, confirm_password }); },
  async updateProfile(profile) {
    const result = await request('patch', '/customers/me', profile);
    return result?.customer ?? result?.data?.customer ?? result?.data ?? result;
  },
  async getAddresses() {
    const result = await request('get', '/customers/me/addresses');
    return result?.addresses ?? result?.data?.addresses ?? result?.data ?? [];
  },
  async createAddress(address) {
    const result = await request('post', '/customers/me/addresses', address);
    return result?.address ?? result?.data?.address ?? result?.data ?? result;
  },
  async updateAddress(addressId, address) {
    const result = await request('put', `/customers/me/addresses/${encodeURIComponent(addressId)}`, address);
    return result?.address ?? result?.data?.address ?? result?.data ?? result;
  },
  async deleteAddress(addressId) {
    return request('delete', `/customers/me/addresses/${encodeURIComponent(addressId)}`);
  },
  async getNotificationPreferences() { const result = await request('get', '/customers/me/notification-preferences'); return result?.data?.preferences ?? result?.preferences; },
  async updateNotificationPreferences(preferences) { const result = await request('patch', '/customers/me/notification-preferences', preferences); return result?.data?.preferences ?? result?.preferences; },
  async getNotifications() { const result = await request('get', '/customers/me/notifications'); return result?.data?.notifications ?? result?.notifications ?? []; },
};
