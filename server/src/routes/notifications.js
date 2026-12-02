const express = require('express');
const { param, validationResult } = require('express-validator');
const Notification = require('../models/Notification');
const { authRequired, attachUser } = require('../middleware/auth');

const router = express.Router();
router.use(authRequired, attachUser);

router.get('/', async (req, res) => {
  const notifications = await Notification.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(100);
  res.json({ notifications });
});

router.patch('/:id/read', param('id').isMongoId(), async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  const n = await Notification.findOne({ _id: req.params.id, userId: req.user._id });
  if (!n) return res.status(404).json({ message: 'Not found' });
  n.read = true;
  await n.save();
  res.json({ notification: n });
});

router.post('/read-all', async (req, res) => {
  await Notification.updateMany({ userId: req.user._id, read: false }, { $set: { read: true } });
  res.json({ message: 'OK' });
});

module.exports = router;
