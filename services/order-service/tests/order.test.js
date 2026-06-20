const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');

const app = require('../src/index.js');

describe('Order Service', () => {
  let server;
  const BASE = 'http://localhost:3098';

  before(() => {
    server = app.listen(3098);
  });

  after(() => {
    server.close();
  });

  it('GET /health returns healthy', async () => {
    const res = await fetch(`${BASE}/health`);
    const body = await res.json();
    assert.strictEqual(body.status, 'healthy');
    assert.strictEqual(body.service, 'order-service');
  });

  it('POST /api/orders rejects missing fields', async () => {
    const res = await fetch(`${BASE}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: 'abc' })
    });
    assert.strictEqual(res.status, 400);
  });
});
