const express = require('express');
const { body, param, validationResult } = require('express-validator');
const Service = require('../models/Service');
const { authRequired, attachUser } = require('../middleware/auth');

const router = express.Router();

router.use(authRequired, attachUser);

function isAdmin(req) {
  return req.userRole === 'admin';
}

router.get('/', async (req, res) => {
  const services = await Service.find().sort({ name: 1 });
  res.json({ services });
});

router.post(
  '/',
  body('name').trim().notEmpty(),
  body('checklist').optional().isArray(),
  body('recurringMonthly').optional().isBoolean(),
  body('recurringYearly').optional().isBoolean(),
  async (req, res) => {
    if (!isAdmin(req)) return res.status(403).json({ message: 'Admin only' });
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const service = await Service.create(req.body);
    res.status(201).json({ service });
  }
);

router.patch(
  '/:id',
  param('id').isMongoId(),
  body('name').optional().trim().notEmpty(),
  body('checklist').optional().isArray(),
  body('recurringMonthly').optional().isBoolean(),
  body('recurringYearly').optional().isBoolean(),
  async (req, res) => {
    if (!isAdmin(req)) return res.status(403).json({ message: 'Admin only' });
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const service = await Service.findById(req.params.id);
    if (!service) return res.status(404).json({ message: 'Not found' });
    Object.assign(service, req.body);
    await service.save();
    res.json({ service });
  }
);

router.delete('/:id', param('id').isMongoId(), async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ message: 'Admin only' });
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  await Service.findByIdAndDelete(req.params.id);
  res.json({ message: 'Deleted' });
});

module.exports = router;
