const Notification = require('../models/Notification');

async function notifyUser({ userId, type, title, message = '', taskId, clientId }) {
  return Notification.create({ userId, type, title, message, taskId, clientId });
}

async function notifyUserOncePerDay({ userId, type, title, message = '', taskId, clientId }) {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  const exists = await Notification.findOne({
    userId,
    taskId,
    type,
    createdAt: { $gte: start },
  });
  if (exists) return null;
  return notifyUser({ userId, type, title, message, taskId, clientId });
}

module.exports = { notifyUser, notifyUserOncePerDay };
