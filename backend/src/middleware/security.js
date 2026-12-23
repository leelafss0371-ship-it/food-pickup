const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const env = require('../config/env');

const securityHelmet = helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
});

const corsMiddleware = cors({
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    const allowed = [env.frontendUrl, 'http://localhost:3000', 'http://127.0.0.1:3000'];
    if (allowed.includes(origin)) return callback(null, true);
    return callback(null, env.isDev);
  },
  credentials: true,
});

const otpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many OTP requests. Please try again in a few minutes.' },
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = {
  securityHelmet,
  corsMiddleware,
  otpLimiter,
  apiLimiter,
};
