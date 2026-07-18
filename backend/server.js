const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDatabase = require('./config/database');
const notificationRoutes = require('./routes/notifications');
const userRoutes = require('./routes/user');
const translationRoutes = require('./routes/translations');

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

connectDatabase();

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'crop-surveillance-backend' });
});

app.use('/notifications', notificationRoutes);
app.use('/user', userRoutes);
app.use('/translations', translationRoutes);

app.listen(port, () => {
  console.log(`Crop surveillance API running on port ${port}`);
});
