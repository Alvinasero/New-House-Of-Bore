import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createApp } from '../src/app.js';
import { readEnv } from '../src/config/env.js';

const env = {
  NODE_ENV: 'test',
  FRONTEND_ORIGINS: ['http://localhost:5173'],
};

async function withServer(prisma, run) {
  const server = createServer(createApp({ env, prisma, logger: false }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  try { await run(`http://127.0.0.1:${address.port}`); }
  finally { await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())); }
}

test('environment configuration rejects missing secrets and invalid database URLs', () => {
  assert.throws(() => readEnv({ NODE_ENV: 'test', SESSION_SECRET: 'short', DATABASE_URL: 'sqlite://local' }), /Invalid backend environment/);
  const result = readEnv({ NODE_ENV: 'test', SESSION_SECRET: 'a'.repeat(32), DATABASE_URL: 'postgresql://u:p@localhost:5432/db' });
  assert.equal(result.PORT, 3000);
  assert.deepEqual(result.FRONTEND_ORIGINS, ['http://localhost:5173']);
});

test('health endpoint returns a structured liveness response without server configuration', async () => {
  await withServer({ $queryRaw: async () => [{ '?column?': 1 }] }, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/v1/health`);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.data.status, 'ok');
    assert.equal(body.data.service, 'house-of-bore-api');
    assert.equal('DATABASE_URL' in body, false);
  });
});

test('readiness reports database status and does not expose connection details', async () => {
  await withServer({ $queryRaw: async () => [{ '?column?': 1 }] }, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/v1/ready`);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).data.database, 'connected');
  });
  await withServer({ $queryRaw: async () => { throw new Error('secret database hostname'); } }, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/v1/ready`);
    const body = await response.json();
    assert.equal(response.status, 503);
    assert.equal(JSON.stringify(body).includes('secret database hostname'), false);
  });
});

test('API rejects unknown routes with the shared error format', async () => {
  await withServer({ $queryRaw: async () => [] }, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/v1/unfinished`);
    const body = await response.json();
    assert.equal(response.status, 404);
    assert.equal(body.error.code, 'NOT_FOUND');
    assert.ok(body.requestId);
  });
});

test('CORS allows the configured frontend and rejects other browser origins', async () => {
  await withServer({ $queryRaw: async () => [] }, async (baseUrl) => {
    const allowed = await fetch(`${baseUrl}/api/v1/health`, { headers: { Origin: 'http://localhost:5173' } });
    assert.equal(allowed.headers.get('access-control-allow-origin'), 'http://localhost:5173');
    const denied = await fetch(`${baseUrl}/api/v1/health`, { headers: { Origin: 'https://unexpected.example' } });
    assert.equal(denied.status, 403);
  });
});
