import { Buffer } from 'node:buffer';
import { AppError } from '../utils/AppError.js';

const HOSTS = {
  sandbox: 'https://sandbox.safaricom.co.ke',
  production: 'https://api.safaricom.co.ke',
};

function timestampNairobi(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Nairobi', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(date).reduce((all, part) => ({ ...all, [part.type]: part.value }), {});
  return `${parts.year}${parts.month}${parts.day}${parts.hour}${parts.minute}${parts.second}`;
}

export function createDarajaClient(env, fetchImpl = globalThis.fetch) {
  let accessToken;
  let tokenExpiresAt = 0;
  let tokenRequest;
  const configured = () => Boolean(env.DARAJA_CONSUMER_KEY && env.DARAJA_CONSUMER_SECRET && env.DARAJA_SHORTCODE && env.DARAJA_PASSKEY && env.DARAJA_CALLBACK_URL);
  function requireConfiguration() {
    if (!configured()) throw new AppError(503, 'MPESA_NOT_CONFIGURED', 'M-PESA payment service is not configured. No payment was initiated.');
    if (!HOSTS[env.DARAJA_ENVIRONMENT]) throw new AppError(503, 'MPESA_CONFIGURATION_INVALID', 'M-PESA payment service configuration is invalid.');
    if (!/^\d{5,7}$/.test(env.DARAJA_SHORTCODE) || !['CustomerPayBillOnline', 'CustomerBuyGoodsOnline'].includes(env.DARAJA_TRANSACTION_TYPE || 'CustomerPayBillOnline') || (env.DARAJA_ACCOUNT_REFERENCE || 'HOUSEOFBore').length > 12 || (env.DARAJA_TRANSACTION_DESCRIPTION || 'HOB order').length > 13) {
      throw new AppError(503, 'MPESA_CONFIGURATION_INVALID', 'M-PESA shortcode, transaction type, account reference, or description is invalid.');
    }
    try {
      const callback = new URL(env.DARAJA_CALLBACK_URL);
      if (callback.protocol !== 'https:' || ['localhost', '127.0.0.1', '::1'].includes(callback.hostname)) throw new Error('callback');
    } catch { throw new AppError(503, 'MPESA_CONFIGURATION_INVALID', 'M-PESA requires a valid public callback URL; production callbacks must use HTTPS.'); }
  }
  async function jsonRequest(url, options) {
    let response;
    try { response = await fetchImpl(url, { ...options, signal: AbortSignal.timeout(12000) }); }
    catch { throw new AppError(503, 'MPESA_PROVIDER_UNAVAILABLE', 'M-PESA could not be reached. Check payment status before trying again.'); }
    let body;
    try { body = await response.json(); } catch { body = null; }
    if (!response.ok || !body || typeof body !== 'object') throw new AppError(503, 'MPESA_PROVIDER_ERROR', 'M-PESA returned an unavailable or invalid response.');
    return body;
  }
  async function token() {
    requireConfiguration();
    if (accessToken && Date.now() < tokenExpiresAt) return accessToken;
    const basic = Buffer.from(`${env.DARAJA_CONSUMER_KEY}:${env.DARAJA_CONSUMER_SECRET}`).toString('base64');
    if (tokenRequest) return tokenRequest;
    tokenRequest = (async () => {
      try {
        const body = await jsonRequest(`${HOSTS[env.DARAJA_ENVIRONMENT]}/oauth/v1/generate?grant_type=client_credentials`, {
          method: 'GET', headers: { Authorization: `Basic ${basic}`, Accept: 'application/json' },
        });
        if (typeof body.access_token !== 'string' || !body.access_token || !Number.isFinite(Number(body.expires_in))) {
          throw new AppError(503, 'MPESA_AUTH_FAILED', 'M-PESA authentication failed. Check the configured credentials.');
        }
        accessToken = body.access_token;
        tokenExpiresAt = Date.now() + Math.max(0, Number(body.expires_in) - 60) * 1000;
        return accessToken;
      } finally { tokenRequest = undefined; }
    })();
    return tokenRequest;
  }
  async function authorizedPost(path, body) {
    const bearer = await token();
    return jsonRequest(`${HOSTS[env.DARAJA_ENVIRONMENT]}${path}`, {
      method: 'POST', headers: { Authorization: `Bearer ${bearer}`, 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body),
    });
  }
  return {
    isConfigured: configured,
    async initiateStkPush({ phoneNumber, amount, accountReference, transactionDesc }) {
      requireConfiguration();
      const timestamp = timestampNairobi();
      const password = Buffer.from(`${env.DARAJA_SHORTCODE}${env.DARAJA_PASSKEY}${timestamp}`).toString('base64');
      return authorizedPost('/mpesa/stkpush/v1/processrequest', {
        BusinessShortCode: env.DARAJA_SHORTCODE, Password: password, Timestamp: timestamp,
        TransactionType: env.DARAJA_TRANSACTION_TYPE || 'CustomerPayBillOnline', Amount: amount,
        PartyA: phoneNumber, PartyB: env.DARAJA_SHORTCODE, PhoneNumber: phoneNumber,
        CallBackURL: env.DARAJA_CALLBACK_URL, AccountReference: String(accountReference || env.DARAJA_ACCOUNT_REFERENCE || 'HOUSEOFBore').slice(0, 12),
        TransactionDesc: transactionDesc || env.DARAJA_TRANSACTION_DESCRIPTION || 'House of Bore order payment',
      });
    },
    async queryStkPush(checkoutRequestId) {
      requireConfiguration();
      const timestamp = timestampNairobi();
      const password = Buffer.from(`${env.DARAJA_SHORTCODE}${env.DARAJA_PASSKEY}${timestamp}`).toString('base64');
      return authorizedPost('/mpesa/stkpushquery/v1/query', {
        BusinessShortCode: env.DARAJA_SHORTCODE, Password: password, Timestamp: timestamp,
        CheckoutRequestID: checkoutRequestId,
      });
    },
  };
}

export { timestampNairobi };
