const rateLimit = require('express-rate-limit');
const config = require('../config');

const buildLimiter = (max, message) =>
  rateLimit({
    windowMs: config.rateLimit.windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        success: false,
        data: null,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message,
          details: { requestId: req.requestId },
        },
      });
    },
  });

const authRateLimiter = buildLimiter(
  config.rateLimit.authMax,
  'Too many authentication requests, please try again later.'
);

const paymentRateLimiter = buildLimiter(
  config.rateLimit.paymentMax,
  'Too many payment attempts, please slow down.'
);

module.exports = {
  authRateLimiter,
  paymentRateLimiter,
};
