const mongoose = require('mongoose');
const UserPreference = require('../models/UserPreference');

async function saveLanguage(req, res) {
  const { userId = 'demo-user', language } = req.body;

  if (!['en', 'hi'].includes(language)) {
    return res.status(400).json({ error: 'Unsupported language. Use en or hi.' });
  }

  if (mongoose.connection.readyState !== 1) {
    return res.json({ userId, language, persisted: false });
  }

  const preference = await UserPreference.findOneAndUpdate(
    { userId },
    { language },
    { new: true, upsert: true }
  );

  res.json({ userId: preference.userId, language: preference.language, persisted: true });
}

module.exports = { saveLanguage };
