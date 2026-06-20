const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');

const app = require('../src/index.js');

describe('Notification Service', () => {
  let server;
  const BASE = 'http://localhost:3097';

  before(() => {
    server = app.listen(3097);
  });

  after(() => {
    server.close();
  });

  it('GET /health returns healthy', async () => {
    const res = await fetch(`${BASE}/health`);
    const body = await res.json();
    assert.strictEqual(body.status, 'healthy');
    assert.strictEqual(body.service, 'notification-service');
  });

  it('POST /api/notifications creates a notification', async () => {
    const res = await fetch(`${BASE}/api/notifications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'order_created', userId: 'user-1', orderId: 'order-1' })
    });
    assert.strictEqual(res.status, 201);
    const n = await res.json();
    assert.strictEqual(n.type, 'order_created');
    assert.strictEqual(n.status, 'sent');
  });
});
