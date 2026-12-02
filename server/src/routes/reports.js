const express = require('express');
const Task = require('../models/Task');
const Client = require('../models/Client');
const { authRequired, attachUser } = require('../middleware/auth');
const { OPEN_TASK_STATUSES } = require('../constants');

const router = express.Router();

router.use(authRequired, attachUser);

router.get('/summary', async (req, res) => {
  if (req.userRole !== 'admin') {
    return res.status(403).json({ message: 'Admin only' });
  }
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfDay = new Date(startOfDay);
  endOfDay.setDate(endOfDay.getDate() + 1);

  const openMatch = { status: { $in: OPEN_TASK_STATUSES } };

  const [pending, inProgress, blocked, completed, overdue, dueToday, byClient] = await Promise.all([
    Task.countDocuments({ status: 'pending' }),
    Task.countDocuments({ status: 'in_progress' }),
    Task.countDocuments({ status: 'blocked' }),
    Task.countDocuments({ status: 'completed' }),
    Task.countDocuments({ ...openMatch, deadline: { $lt: now } }),
    Task.countDocuments({
      ...openMatch,
      deadline: { $gte: startOfDay, $lt: endOfDay },
    }),
    Task.aggregate([
      { $match: { status: { $in: OPEN_TASK_STATUSES } } },
      { $group: { _id: '$clientId', count: { $sum: 1 } } },
      { $lookup: { from: 'clients', localField: '_id', foreignField: '_id', as: 'client' } },
      { $unwind: '$client' },
      { $project: { name: '$client.name', count: 1 } },
      { $sort: { count: -1 } },
      { $limit: 20 },
    ]),
  ]);

  const clientCount = await Client.countDocuments({ isArchived: false });

  res.json({
    tasks: { pending, inProgress, blocked, completed, overdue, dueToday },
    clientCount,
    openTasksByClient: byClient,
  });
});

module.exports = router;
