const rateLimit = require('express-rate-limit');

const noop = (_req, _res, next) => next();

function build(opts) {
  if (process.env.SKIP_RATE_LIMIT === 'true') return noop;
  return rateLimit(opts);
}

const loginLimiter = build({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many login attempts, try again later' },
});

const otpLimiter = build({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many OTP requests, try again later' },
});

module.exports = { loginLimiter, otpLimiter };
