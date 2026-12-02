const express = require('express');
const Task = require('../models/Task');
const Notification = require('../models/Notification');
const { authRequired, attachUser } = require('../middleware/auth');
const { OPEN_TASK_STATUSES } = require('../constants');

const router = express.Router();
router.use(authRequired, attachUser);

router.get('/stats', async (req, res) => {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfDay = new Date(startOfDay);
  endOfDay.setDate(endOfDay.getDate() + 1);
  const in7 = new Date(now);
  in7.setDate(in7.getDate() + 7);
  const weekAgo = new Date(now);
  weekAgo.setDate(weekAgo.getDate() - 7);

  const taskFilter =
    req.userRole === 'admin' ? {} : { assignedTo: req.user._id, status: { $ne: 'cancelled' } };

  const openFilter = { ...taskFilter, status: { $in: OPEN_TASK_STATUSES } };

  const [
    pending,
    inProgress,
    blocked,
    completedThisWeek,
    overdue,
    dueToday,
    dueWeek,
    unread,
  ] = await Promise.all([
    Task.countDocuments({ ...taskFilter, status: 'pending' }),
    Task.countDocuments({ ...taskFilter, status: 'in_progress' }),
    Task.countDocuments({ ...taskFilter, status: 'blocked' }),
    Task.countDocuments({
      ...taskFilter,
      status: 'completed',
      updatedAt: { $gte: weekAgo },
    }),
    Task.countDocuments({
      ...openFilter,
      deadline: { $lt: now },
    }),
    Task.countDocuments({
      ...openFilter,
      deadline: { $gte: startOfDay, $lt: endOfDay },
    }),
    Task.countDocuments({
      ...openFilter,
      deadline: { $gte: now, $lte: in7 },
    }),
    Notification.countDocuments({ userId: req.user._id, read: false }),
  ]);

  const upcoming = await Task.find({
    ...openFilter,
    deadline: { $gte: now },
  })
    .sort({ deadline: 1 })
    .limit(5)
    .populate('clientId', 'name phone');

  res.json({
    counts: {
      pending,
      inProgress,
      blocked,
      completedThisWeek,
      overdue,
      dueToday,
      dueWeek,
      unreadNotifications: unread,
    },
    upcomingTasks: upcoming,
  });
});

module.exports = router;
