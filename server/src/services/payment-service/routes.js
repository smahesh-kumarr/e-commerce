const express = require('express');
const controller = require('./controller');
const validate = require('../../shared/middleware/validate');
const { authenticate } = require('../../shared/middleware/auth');
const { paymentRateLimiter } = require('../../shared/middleware/rateLimiter');
const { simulatePaymentSchema } = require('./validation');

const router = express.Router();

router.post(
  '/simulate',
  authenticate,
  paymentRateLimiter,
  validate(simulatePaymentSchema),
  controller.simulate
);

module.exports = router;
