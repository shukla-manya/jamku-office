const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Otp = require('../models/Otp');
const { authRequired, attachUser } = require('../middleware/auth');
const { loginLimiter, otpLimiter } = require('../middleware/rateLimits');

const router = express.Router();

function signToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      permissions: user.permissions || [],
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

router.post(
  '/login',
  loginLimiter,
  body('mobile').trim().notEmpty(),
  body('password').notEmpty(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    const { mobile, password } = req.body;
    const user = await User.findOne({ mobile }).select('+password');
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    const token = signToken(user);
    return res.json({ token, user: user.toJSON() });
  }
);

router.post(
  '/forgot-password',
  otpLimiter,
  body('mobile').trim().notEmpty(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    const { mobile } = req.body;
    const user = await User.findOne({ mobile });
    if (!user) {
      return res.json({ message: 'If an account exists, an OTP was sent.' });
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const codeHash = await bcrypt.hash(code, 10);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await Otp.deleteMany({ mobile, purpose: 'reset_password' });
    await Otp.create({ mobile, codeHash, purpose: 'reset_password', expiresAt });
    console.info(`[OTP] Password reset for ${mobile}: ${code}`);
    const payload = { message: 'If an account exists, an OTP was sent.' };
    if (process.env.NODE_ENV !== 'production') {
      payload.devOtp = code;
    }
    return res.json(payload);
  }
);

router.post(
  '/verify-otp',
  otpLimiter,
  body('mobile').trim().notEmpty(),
  body('code').trim().notEmpty(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    const { mobile, code } = req.body;
    const otp = await Otp.findOne({ mobile, purpose: 'reset_password' }).sort({ createdAt: -1 });
    if (!otp || otp.expiresAt < new Date()) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }
    const ok = await bcrypt.compare(code, otp.codeHash);
    if (!ok) {
      return res.status(400).json({ message: 'Invalid OTP' });
    }
    return res.json({ message: 'OTP verified', verified: true });
  }
);

router.post(
  '/reset-password',
  otpLimiter,
  body('mobile').trim().notEmpty(),
  body('code').trim().notEmpty(),
  body('newPassword').isLength({ min: 6 }),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    const { mobile, code, newPassword } = req.body;
    const otp = await Otp.findOne({ mobile, purpose: 'reset_password' }).sort({ createdAt: -1 });
    if (!otp || otp.expiresAt < new Date()) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }
    const ok = await bcrypt.compare(code, otp.codeHash);
    if (!ok) {
      return res.status(400).json({ message: 'Invalid OTP' });
    }
    const user = await User.findOne({ mobile });
    if (!user) {
      return res.status(400).json({ message: 'User not found' });
    }
    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    await Otp.deleteMany({ mobile, purpose: 'reset_password' });
    return res.json({ message: 'Password updated' });
  }
);

router.get('/me', authRequired, attachUser, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
