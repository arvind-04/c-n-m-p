const express = require('express');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(express.json());

const notifications = [];

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'notification-service', timestamp: new Date().toISOString() });
});

app.get('/ready', (req, res) => {
  res.json({ status: 'ready' });
});

app.get('/api/notifications', (req, res) => {
  const { userId } = req.query;
  let result = notifications;
  if (userId) result = result.filter(n => n.userId === userId);
  res.json(result);
});

app.post('/api/notifications', (req, res) => {
  const { type, orderId, userId } = req.body;
  if (!type || !userId) return res.status(400).json({ error: 'type and userId required' });

  const notification = {
    id: uuidv4(),
    type,
    orderId: orderId || null,
    userId,
    status: 'sent',
    createdAt: new Date().toISOString()
  };
  notifications.push(notification);
  console.log(`[NOTIFY] ${type} for user ${userId}${orderId ? ` order ${orderId}` : ''}`);
  res.status(201).json(notification);
});

if (require.main === module) {
  const PORT = process.env.PORT || 3003;
  const server = app.listen(PORT, () => {
    console.log(`notification-service running on port ${PORT}`);
  });

  process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down gracefully');
    server.close(() => process.exit(0));
  });
}

module.exports = app;
