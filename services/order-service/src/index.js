const express = require('express');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(express.json());

const orders = new Map();
const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://localhost:3001';

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'order-service', timestamp: new Date().toISOString() });
});

app.get('/ready', (req, res) => {
  res.json({ status: 'ready' });
});

app.get('/api/orders', (req, res) => {
  const { userId } = req.query;
  let result = Array.from(orders.values());
  if (userId) result = result.filter(o => o.userId === userId);
  res.json(result);
});

app.get('/api/orders/:id', (req, res) => {
  const order = orders.get(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json(order);
});

app.post('/api/orders', async (req, res) => {
  const { userId, items, total } = req.body;
  if (!userId || !items || !total) {
    return res.status(400).json({ error: 'userId, items, and total required' });
  }

  try {
    const userRes = await fetch(`${USER_SERVICE_URL}/api/users/${userId}`);
    if (!userRes.ok) return res.status(404).json({ error: 'User not found' });
  } catch {
    return res.status(503).json({ error: 'User service unavailable' });
  }

  const order = {
    id: uuidv4(),
    userId,
    items,
    total,
    status: 'pending',
    createdAt: new Date().toISOString()
  };
  orders.set(order.id, order);

  // Notify notification service (fire and forget)
  const NOTIFICATION_URL = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3003';
  fetch(`${NOTIFICATION_URL}/api/notifications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'order_created', orderId: order.id, userId })
  }).catch(() => {});

  res.status(201).json(order);
});

app.patch('/api/orders/:id/status', (req, res) => {
  const order = orders.get(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  const { status } = req.body;
  if (!status) return res.status(400).json({ error: 'status required' });
  order.status = status;
  res.json(order);
});

if (require.main === module) {
  const PORT = process.env.PORT || 3002;
  const server = app.listen(PORT, () => {
    console.log(`order-service running on port ${PORT}`);
  });

  process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down gracefully');
    server.close(() => process.exit(0));
  });
}

module.exports = app;
