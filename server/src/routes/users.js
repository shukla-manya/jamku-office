const express = require('express');
const bcrypt = require('bcryptjs');
const { body, param, validationResult } = require('express-validator');
const User = require('../models/User');
const { authRequired, attachUser } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');

const router = express.Router();

router.get('/me', authRequired, attachUser, (req, res) => {
  res.json({ user: req.user });
});

router.patch(
  '/me',
  authRequired,
  attachUser,
  body('name').optional().trim().notEmpty(),
  body('password').optional().isLength({ min: 6 }),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { name, password } = req.body;
    if (name) req.user.name = name;
    if (password) req.user.password = await bcrypt.hash(password, 10);
    await req.user.save();
    res.json({ user: req.user });
  }
);

router.get('/', authRequired, attachUser, requireRole('admin'), async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.json({ users });
});

router.post(
  '/',
  authRequired,
  attachUser,
  requireRole('admin'),
  body('name').trim().notEmpty(),
  body('mobile').trim().notEmpty(),
  body('password').isLength({ min: 6 }),
  body('role').optional().isIn(['admin', 'employee']),
  body('permissions').optional().isArray(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { name, mobile, password, role, permissions } = req.body;
    const exists = await User.findOne({ mobile });
    if (exists) return res.status(409).json({ message: 'Mobile already registered' });
    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      mobile,
      password: hash,
      role: role || 'employee',
      permissions: permissions || ['view_clients', 'edit_tasks'],
    });
    res.status(201).json({ user });
  }
);

router.patch(
  '/:id',
  authRequired,
  attachUser,
  requireRole('admin'),
  param('id').isMongoId(),
  body('name').optional().trim().notEmpty(),
  body('role').optional().isIn(['admin', 'employee']),
  body('permissions').optional().isArray(),
  body('isActive').optional().isBoolean(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'Not found' });
    const { name, role, permissions, isActive } = req.body;
    if (name) user.name = name;
    if (role) user.role = role;
    if (permissions) user.permissions = permissions;
    if (typeof isActive === 'boolean') user.isActive = isActive;
    await user.save();
    res.json({ user });
  }
);

module.exports = router;
