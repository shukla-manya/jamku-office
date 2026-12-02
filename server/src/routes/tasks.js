const express = require('express');
const mongoose = require('mongoose');
const { body, param, query, validationResult } = require('express-validator');
const Task = require('../models/Task');
const Service = require('../models/Service');
const Client = require('../models/Client');
const { authRequired, attachUser } = require('../middleware/auth');
const { notifyUser } = require('../utils/notifications');

const router = express.Router();
router.use(authRequired, attachUser);

function canEditTasks(req) {
  return req.userRole === 'admin' || (req.user.permissions || []).includes('edit_tasks');
}

function checklistFromService(service) {
  return (service.checklist || [])
    .slice()
    .sort((a, b) => (a.order || 0) - (b.order || 0))
    .map((c) => ({
      stepName: c.stepName,
      isMandatory: !!c.isMandatory,
      done: false,
    }));
}

router.get(
  '/',
  query('status')
    .optional()
    .isIn(['pending', 'in_progress', 'blocked', 'completed', 'cancelled']),
  query('clientId').optional().isMongoId(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const filter = {};
    if (req.userRole !== 'admin') {
      filter.assignedTo = req.user._id;
    }
    if (req.query.status) filter.status = req.query.status;
    if (req.query.clientId) filter.clientId = req.query.clientId;
    const tasks = await Task.find(filter)
      .populate('clientId', 'name phone tags')
      .populate('serviceId', 'name')
      .populate('assignedTo', 'name mobile')
      .populate('createdBy', 'name mobile')
      .sort({ deadline: 1 });
    res.json({ tasks });
  }
);

router.get('/:id', param('id').isMongoId(), async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  const task = await Task.findById(req.params.id)
    .populate('clientId')
    .populate('serviceId')
    .populate('assignedTo', 'name mobile')
    .populate('createdBy', 'name mobile');
  if (!task) return res.status(404).json({ message: 'Not found' });
  if (req.userRole !== 'admin' && String(task.assignedTo._id) !== String(req.user._id)) {
    return res.status(403).json({ message: 'Forbidden' });
  }
  res.json({ task });
});

router.post(
  '/',
  body('title').trim().notEmpty(),
  body('clientId').isMongoId(),
  body('assignedTo').isMongoId(),
  body('deadline').isISO8601(),
  body('serviceId').optional().isMongoId(),
  body('checklist').optional().isArray(),
  body('priority').optional().isIn(['low', 'normal', 'high']),
  async (req, res) => {
    if (!canEditTasks(req)) return res.status(403).json({ message: 'Missing edit_tasks permission' });
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const client = await Client.findById(req.body.clientId);
    if (!client) return res.status(400).json({ message: 'Invalid client' });
    let checklist = req.body.checklist;
    if (req.body.serviceId) {
      const service = await Service.findById(req.body.serviceId);
      if (!service) return res.status(400).json({ message: 'Invalid service' });
      checklist = checklistFromService(service);
    }
    if (!checklist || checklist.length === 0) {
      checklist = [{ stepName: 'Complete work', isMandatory: true, done: false }];
    }
    const task = await Task.create({
      title: req.body.title,
      clientId: req.body.clientId,
      serviceId: req.body.serviceId || undefined,
      assignedTo: req.body.assignedTo,
      createdBy: req.user._id,
      deadline: new Date(req.body.deadline),
      checklist,
      source: 'manual',
      priority: req.body.priority || 'normal',
    });
    const populated = await Task.findById(task._id)
      .populate('clientId', 'name phone')
      .populate('serviceId', 'name')
      .populate('assignedTo', 'name mobile');
    await notifyUser({
      userId: req.body.assignedTo,
      type: 'task_assigned',
      title: 'New task assigned',
      message: task.title,
      taskId: task._id,
      clientId: task.clientId,
    });
    res.status(201).json({ task: populated });
  }
);

router.patch(
  '/:id',
  param('id').isMongoId(),
  body('status').optional().isIn(['pending', 'in_progress', 'blocked', 'completed', 'cancelled']),
  body('deadline').optional().isISO8601(),
  body('checklist').optional().isArray(),
  body('assignedTo').optional().isMongoId(),
  body('priority').optional().isIn(['low', 'normal', 'high']),
  body('blockedReason').optional().isString(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Not found' });
    const isAssignee = String(task.assignedTo) === String(req.user._id);
    if (req.userRole !== 'admin' && !isAssignee) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    if (req.body.assignedTo && req.userRole !== 'admin') {
      return res.status(403).json({ message: 'Only admin can reassign' });
    }
    const prevStatus = task.status;
    if (req.body.status) task.status = req.body.status;
    if (req.body.deadline) task.deadline = new Date(req.body.deadline);
    if (req.body.priority) task.priority = req.body.priority;
    if (typeof req.body.blockedReason === 'string') task.blockedReason = req.body.blockedReason;
    if (req.body.assignedTo && req.userRole === 'admin') {
      task.assignedTo = new mongoose.Types.ObjectId(req.body.assignedTo);
      await notifyUser({
        userId: task.assignedTo,
        type: 'task_assigned',
        title: 'Task reassigned to you',
        message: task.title,
        taskId: task._id,
        clientId: task.clientId,
      });
    }
    if (req.body.checklist) {
      task.checklist = req.body.checklist.map((c) => ({
        stepName: c.stepName,
        isMandatory: !!c.isMandatory,
        done: !!c.done,
        completedAt: c.done ? c.completedAt || new Date() : undefined,
      }));
    }
    await task.save();

    if (prevStatus !== 'completed' && task.status === 'completed') {
      const creatorId = String(task.createdBy);
      const actorId = String(req.user._id);
      if (creatorId !== actorId) {
        await notifyUser({
          userId: task.createdBy,
          type: 'task_completed',
          title: 'Task completed',
          message: task.title,
          taskId: task._id,
          clientId: task.clientId,
        });
      }
    }

    const populated = await Task.findById(task._id)
      .populate('clientId', 'name phone')
      .populate('serviceId', 'name')
      .populate('assignedTo', 'name mobile');
    res.json({ task: populated });
  }
);

router.delete('/:id', param('id').isMongoId(), async (req, res) => {
  if (req.userRole !== 'admin') return res.status(403).json({ message: 'Admin only' });
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  await Task.findByIdAndDelete(req.params.id);
  res.json({ message: 'Deleted' });
});

module.exports = router;
