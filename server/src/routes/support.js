const express = require('express');
const { body, validationResult } = require('express-validator');
const SupportMessage = require('../models/SupportMessage');
const { authRequired, attachUser } = require('../middleware/auth');

const router = express.Router();

router.post(
  '/contact',
  authRequired,
  attachUser,
  body('subject').trim().notEmpty(),
  body('message').trim().notEmpty(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const msg = await SupportMessage.create({
      name: req.user.name,
      email: `${req.user.mobile}@placeholder.local`,
      subject: req.body.subject,
      message: req.body.message,
      userId: req.user._id,
    });
    res.status(201).json({ ticket: msg });
  }
);

module.exports = router;
