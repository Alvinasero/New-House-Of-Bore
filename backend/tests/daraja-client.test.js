import test from 'node:test';
import assert from 'node:assert/strict';
import { createDarajaClient } from '../src/services/darajaClient.js';

const config = {
  NODE_ENV: 'test', DARAJA_ENVIRONMENT: 'sandbox', DARAJA_CONSUMER_KEY: 'test-key',
  DARAJA_CONSUMER_SECRET: 'test-secret', DARAJA_SHORTCODE: '123456',
  DARAJA_PASSKEY: 'test-passkey', DARAJA_CALLBACK_URL: 'https://example.test/api/v1/payments/mpesa/callback',
  DARAJA_TRANSACTION_TYPE: 'CustomerPayBillOnline', DARAJA_ACCOUNT_REFERENCE: 'HOUSEOFBore',
  DARAJA_TRANSACTION_DESCRIPTION: 'House of Bore order payment',
};
const json = (value) => ({ ok: true, json: async () => value });

test('Daraja client obtains and reuses an OAuth token for STK calls', async () => {
  const calls = [];
  const fetchMock = async (url, options) => {
    calls.push({ url, options });
    if (url.includes('/oauth/')) return json({ access_token: 'mock-access-token', expires_in: '3599' });
    if (url.includes('/processrequest')) return json({ ResponseCode: '0', CheckoutRequestID: 'ws_CO_mock', MerchantRequestID: 'merchant_mock' });
    return json({ ResponseCode: '0', ResultCode: '0', ResultDesc: 'Success' });
  };
  const client = createDarajaClient(config, fetchMock);
  const push = await client.initiateStkPush({ phoneNumber: '254712345678', amount: 1250, accountReference: 'HOB-ORDER' });
  const query = await client.queryStkPush('ws_CO_mock');
  assert.equal(push.CheckoutRequestID, 'ws_CO_mock');
  assert.equal(query.ResultCode, '0');
  assert.equal(calls.filter((call) => call.url.includes('/oauth/')).length, 1);
  assert.equal(calls[0].url, 'https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials');
  assert.equal(calls[1].options.headers.Authorization, 'Bearer mock-access-token');
  assert.equal(calls[1].options.headers.Authorization.includes('test-secret'), false);
  const body = JSON.parse(calls[1].options.body);
  assert.equal(body.PhoneNumber, '254712345678');
  assert.equal(body.Amount, 1250);
  assert.equal(body.AccountReference, 'HOB-ORDER');
  assert.equal(body.Password.includes('test-passkey'), false);
});

test('Daraja client rejects missing configuration before contacting Safaricom', async () => {
  let called = false;
  const client = createDarajaClient({ DARAJA_ENVIRONMENT: 'sandbox' }, async () => { called = true; return json({}); });
  await assert.rejects(client.initiateStkPush({ phoneNumber: '254712345678', amount: 100 }), { code: 'MPESA_NOT_CONFIGURED' });
  assert.equal(called, false);
});

test('production requires an HTTPS non-local callback URL', async () => {
  const client = createDarajaClient({ ...config, NODE_ENV: 'production', DARAJA_CALLBACK_URL: 'http://localhost/callback' }, async () => json({}));
  await assert.rejects(client.queryStkPush('checkout-reference'), { code: 'MPESA_CONFIGURATION_INVALID' });
});
