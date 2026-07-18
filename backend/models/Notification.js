const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    messageKey: { type: String, required: true },
    severity: { type: String, enum: ['low', 'medium', 'high', 'success'], default: 'medium' },
    zone: { type: String, default: '' },
    unread: { type: Boolean, default: true },
    userId: { type: String, default: 'demo-user' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Notification', notificationSchema);
