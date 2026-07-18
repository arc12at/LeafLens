const mongoose = require('mongoose');
const Notification = require('../models/Notification');

const fallbackNotifications = [
  { id: 'demo-1', messageKey: 'tomatoDisease', severity: 'high', zone: 'A', unread: true },
  { id: 'demo-2', messageKey: 'highPestActivity', severity: 'medium', zone: '3', unread: true },
  { id: 'demo-3', messageKey: 'scanCompleted', severity: 'success', zone: 'Lab', unread: false },
];

async function getNotifications(req, res) {
  const userId = req.query.userId || 'demo-user';

  if (mongoose.connection.readyState !== 1) {
    return res.json({ notifications: fallbackNotifications });
  }

  const notifications = await Notification.find({ userId }).sort({ createdAt: -1 }).limit(20);
  res.json({ notifications });
}

module.exports = { getNotifications };
