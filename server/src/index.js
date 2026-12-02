require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const authRoutes = require('./routes/auth');
const usersRoutes = require('./routes/users');
const clientsRoutes = require('./routes/clients');
const servicesRoutes = require('./routes/services');
const tasksRoutes = require('./routes/tasks');
const documentsRoutes = require('./routes/documents');
const notificationsRoutes = require('./routes/notifications');
const reportsRoutes = require('./routes/reports');
const dashboardRoutes = require('./routes/dashboard');
const supportRoutes = require('./routes/support');
const { startCronJobs } = require('./jobs/cron');

const app = express();
const PORT = process.env.PORT || 5000;

app.set('trust proxy', 1);

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));

app.use('/uploads', express.static(path.resolve(process.env.UPLOAD_DIR || './uploads')));

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/clients', clientsRoutes);
app.use('/api/services', servicesRoutes);
app.use('/api/tasks', tasksRoutes);
app.use('/api/documents', documentsRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/support', supportRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: 'Server error' });
});

mongoose
  .connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/jamku_office')
  .then(() => {
    console.info('MongoDB connected');
    startCronJobs();
    app.listen(PORT, () => console.info(`API http://localhost:${PORT}`));
  })
  .catch((e) => {
    console.error('MongoDB connection failed', e);
    process.exit(1);
  });
