require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../src/models/User');
const Service = require('../src/models/Service');
const Client = require('../src/models/Client');
const Task = require('../src/models/Task');

async function main() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/jamku_office';
  await mongoose.connect(uri);
  const mobile = '9999999999';
  let admin = await User.findOne({ mobile });
  const hash = await bcrypt.hash('Admin@123', 10);
  if (!admin) {
    admin = await User.create({
      name: 'Demo Admin',
      mobile,
      password: hash,
      role: 'admin',
      permissions: ['view_clients', 'manage_clients', 'edit_tasks'],
    });
    console.info('Created admin', mobile, '/ Admin@123');
  } else {
    admin.password = hash;
    admin.role = 'admin';
    await admin.save();
    console.info('Reset admin password', mobile, '/ Admin@123');
  }

  let employee = await User.findOne({ mobile: '8888888888' });
  if (!employee) {
    employee = await User.create({
      name: 'Demo Employee',
      mobile: '8888888888',
      password: await bcrypt.hash('Employee@123', 10),
      role: 'employee',
      permissions: ['view_clients', 'edit_tasks'],
    });
    console.info('Created employee 8888888888 / Employee@123');
  }

  let gst = await Service.findOne({ name: 'GST Monthly' });
  if (!gst) {
    gst = await Service.create({
      name: 'GST Monthly',
      description: 'GSTR-1 / 3B style checklist',
      recurringMonthly: true,
      checklist: [
        { stepName: 'Collect sales data', isMandatory: true, order: 1 },
        { stepName: 'Reconcile purchases', isMandatory: true, order: 2 },
        { stepName: 'File return', isMandatory: true, order: 3 },
      ],
    });
  }

  let itr = await Service.findOne({ name: 'ITR Filing' });
  if (!itr) {
    itr = await Service.create({
      name: 'ITR Filing',
      recurringMonthly: false,
      recurringYearly: true,
      checklist: [
        { stepName: 'Collect Form 16 / AIS', isMandatory: true, order: 1 },
        { stepName: 'Compute tax', isMandatory: true, order: 2 },
        { stepName: 'File ITR', isMandatory: true, order: 3 },
      ],
    });
  } else {
    itr.recurringYearly = true;
    await itr.save();
  }

  let client = await Client.findOne({ phone: '7777777777' });
  if (!client) {
    client = await Client.create({
      name: 'Demo Client Pvt Ltd',
      phone: '7777777777',
      tags: ['priority'],
      services: [gst._id, itr._id],
    });
    console.info('Created demo client');
  }

  const taskCount = await Task.countDocuments({ clientId: client._id });
  if (taskCount === 0) {
    await Task.create({
      title: 'Prepare GST for demo client',
      clientId: client._id,
      serviceId: gst._id,
      assignedTo: employee._id,
      createdBy: admin._id,
      deadline: new Date(Date.now() + 3 * 86400000),
      checklist: gst.checklist.map((c) => ({
        stepName: c.stepName,
        isMandatory: c.isMandatory,
        done: false,
      })),
      source: 'manual',
    });
    console.info('Created sample task for employee');
  }

  await mongoose.disconnect();
  console.info('Seed complete');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
