const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const Client = require('../models/Client');
const { authRequired, attachUser } = require('../middleware/auth');

const router = express.Router();

function can(req, perm) {
  if (req.userRole === 'admin') return true;
  return (req.user.permissions || []).includes(perm);
}

router.use(authRequired, attachUser);

router.get('/', query('tag').optional().trim(), query('search').optional().trim(), async (req, res) => {
  if (!can(req, 'view_clients')) {
    return res.status(403).json({ message: 'Missing view_clients permission' });
  }
  const q = { isArchived: false };
  if (req.query.tag) {
    q.tags = req.query.tag;
  }
  if (req.query.search) {
    const s = req.query.search.trim();
    q.$or = [{ name: new RegExp(s, 'i') }, { phone: new RegExp(s, 'i') }];
  }
  const clients = await Client.find(q).populate('services').sort({ updatedAt: -1 });
  res.json({ clients });
});

router.get('/:id', param('id').isMongoId(), async (req, res) => {
  if (!can(req, 'view_clients')) {
    return res.status(403).json({ message: 'Missing view_clients permission' });
  }
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  const client = await Client.findById(req.params.id).populate('services');
  if (!client) return res.status(404).json({ message: 'Not found' });
  res.json({ client });
});

router.post(
  '/',
  body('name').trim().notEmpty(),
  body('phone').trim().notEmpty(),
  body('tags').optional().isArray(),
  body('services').optional().isArray(),
  body('notes').optional().isString(),
  async (req, res) => {
    if (!can(req, 'manage_clients') && req.userRole !== 'admin') {
      return res.status(403).json({ message: 'Missing manage_clients permission' });
    }
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const client = await Client.create(req.body);
    const populated = await client.populate('services');
    res.status(201).json({ client: populated });
  }
);

router.patch(
  '/:id',
  param('id').isMongoId(),
  body('name').optional().trim().notEmpty(),
  body('phone').optional().trim().notEmpty(),
  body('tags').optional().isArray(),
  body('services').optional().isArray(),
  body('notes').optional().isString(),
  body('isArchived').optional().isBoolean(),
  async (req, res) => {
    if (!can(req, 'manage_clients') && req.userRole !== 'admin') {
      return res.status(403).json({ message: 'Missing manage_clients permission' });
    }
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const client = await Client.findById(req.params.id);
    if (!client) return res.status(404).json({ message: 'Not found' });
    Object.assign(client, req.body);
    await client.save();
    res.json({ client: await client.populate('services') });
  }
);

router.delete('/:id', param('id').isMongoId(), async (req, res) => {
  if (req.userRole !== 'admin') {
    return res.status(403).json({ message: 'Only admin can archive clients' });
  }
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  const client = await Client.findById(req.params.id);
  if (!client) return res.status(404).json({ message: 'Not found' });
  client.isArchived = true;
  await client.save();
  res.json({ message: 'Archived' });
});

module.exports = router;
