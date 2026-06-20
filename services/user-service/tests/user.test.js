const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');

const app = require('../src/index.js');

describe('User Service', () => {
  let server;
  const BASE = 'http://localhost:3099';

  before(() => {
    server = app.listen(3099);
  });

  after(() => {
    server.close();
  });

  it('GET /health returns healthy', async () => {
    const res = await fetch(`${BASE}/health`);
    const body = await res.json();
    assert.strictEqual(body.status, 'healthy');
    assert.strictEqual(body.service, 'user-service');
  });

  it('POST /api/users creates a user', async () => {
    const res = await fetch(`${BASE}/api/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Alice', email: 'alice@test.com' })
    });
    assert.strictEqual(res.status, 201);
    const user = await res.json();
    assert.strictEqual(user.name, 'Alice');
    assert.ok(user.id);
  });

  it('POST /api/users rejects missing fields', async () => {
    const res = await fetch(`${BASE}/api/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Bob' })
    });
    assert.strictEqual(res.status, 400);
  });
});
