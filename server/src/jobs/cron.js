const cron = require('node-cron');
const Task = require('../models/Task');
const Client = require('../models/Client');
const Service = require('../models/Service');
const User = require('../models/User');
const { notifyUser, notifyUserOncePerDay } = require('../utils/notifications');
const { OPEN_TASK_STATUSES } = require('../constants');

function addDays(d, n) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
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

async function defaultAssigneeId() {
  const admin = await User.findOne({ role: 'admin', isActive: true });
  if (admin) return admin._id;
  const any = await User.findOne({ isActive: true });
  return any?._id;
}

async function runDueSoonAndOverdue() {
  const now = new Date();
  const soon = addDays(now, 2);

  const dueSoon = await Task.find({
    status: { $in: OPEN_TASK_STATUSES },
    deadline: { $gte: now, $lte: soon },
  });
  for (const t of dueSoon) {
    await notifyUserOncePerDay({
      userId: t.assignedTo,
      type: 'deadline_reminder',
      title: 'Task deadline approaching',
      message: t.title,
      taskId: t._id,
      clientId: t.clientId,
    });
  }

  const overdue = await Task.find({
    status: { $in: OPEN_TASK_STATUSES },
    deadline: { $lt: now },
  });
  for (const t of overdue) {
    await notifyUserOncePerDay({
      userId: t.assignedTo,
      type: 'task_overdue',
      title: 'Task is overdue',
      message: t.title,
      taskId: t._id,
      clientId: t.clientId,
    });
  }

  console.info(
    `[cron] daily alerts: due-soon scanned ${dueSoon.length}, overdue scanned ${overdue.length}`
  );
}

async function runMonthlyCompliance() {
  const services = await Service.find({ recurringMonthly: true });
  if (services.length === 0) {
    console.info('[cron] monthly compliance: no recurring services');
    return;
  }
  const assignee = await defaultAssigneeId();
  if (!assignee) {
    console.warn('[cron] monthly compliance: no user to assign');
    return;
  }
  const periodKey = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
  let created = 0;
  for (const service of services) {
    const clients = await Client.find({
      services: service._id,
      isArchived: false,
    });
    for (const client of clients) {
      const recurrenceKey = `${client._id}-${service._id}-M-${periodKey}`;
      const exists = await Task.findOne({ recurrenceKey });
      if (exists) continue;
      const deadline = addDays(new Date(), 14);
      const checklist = checklistFromService(service);
      if (checklist.length === 0) {
        checklist.push({ stepName: 'Complete compliance', isMandatory: true, done: false });
      }
      await Task.create({
        title: `${service.name} — ${periodKey}`,
        clientId: client._id,
        serviceId: service._id,
        assignedTo: assignee,
        createdBy: assignee,
        deadline,
        checklist,
        source: 'recurring',
        recurrenceKey,
      });
      created += 1;
      await notifyUser({
        userId: assignee,
        type: 'recurring_task',
        title: 'Recurring task created',
        message: `${service.name} for ${client.name}`,
      });
    }
  }
  console.info(`[cron] monthly compliance: created ${created} tasks`);
}

async function runYearlyCompliance() {
  const services = await Service.find({ recurringYearly: true });
  if (services.length === 0) {
    console.info('[cron] yearly compliance: no recurring services');
    return;
  }
  const assignee = await defaultAssigneeId();
  if (!assignee) {
    console.warn('[cron] yearly compliance: no user to assign');
    return;
  }
  const year = new Date().getFullYear();
  let created = 0;
  for (const service of services) {
    const clients = await Client.find({
      services: service._id,
      isArchived: false,
    });
    for (const client of clients) {
      const recurrenceKey = `${client._id}-${service._id}-Y-${year}`;
      const exists = await Task.findOne({ recurrenceKey });
      if (exists) continue;
      const deadline = addDays(new Date(), 60);
      const checklist = checklistFromService(service);
      if (checklist.length === 0) {
        checklist.push({ stepName: 'Complete annual compliance', isMandatory: true, done: false });
      }
      await Task.create({
        title: `${service.name} — FY ${year}`,
        clientId: client._id,
        serviceId: service._id,
        assignedTo: assignee,
        createdBy: assignee,
        deadline,
        checklist,
        source: 'recurring',
        recurrenceKey,
      });
      created += 1;
      await notifyUser({
        userId: assignee,
        type: 'recurring_task',
        title: 'Yearly recurring task created',
        message: `${service.name} for ${client.name}`,
      });
    }
  }
  console.info(`[cron] yearly compliance: created ${created} tasks`);
}

function startCronJobs() {
  cron.schedule('0 8 * * *', () => {
    runDueSoonAndOverdue().catch((e) => console.error('[cron] daily alerts', e));
  });
  cron.schedule('5 0 1 * *', () => {
    runMonthlyCompliance().catch((e) => console.error('[cron] monthly', e));
  });
  cron.schedule('15 0 1 1 *', () => {
    runYearlyCompliance().catch((e) => console.error('[cron] yearly', e));
  });
  console.info('[cron] scheduled: daily 08:00 alerts, monthly 1st 00:05, yearly Jan 1 00:15');
}

module.exports = {
  startCronJobs,
  runDueSoonAndOverdue,
  runMonthlyCompliance,
  runYearlyCompliance,
};
