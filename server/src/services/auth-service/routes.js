const express = require('express');
const controller = require('./controller');
const validate = require('../../shared/middleware/validate');
const { authenticate } = require('../../shared/middleware/auth');
const { authRateLimiter } = require('../../shared/middleware/rateLimiter');
const { registerSchema, loginSchema } = require('./validation');

const router = express.Router();

router.post('/register', authRateLimiter, validate(registerSchema), controller.register);
router.post('/login', authRateLimiter, validate(loginSchema), controller.login);
router.get('/me', authenticate, controller.me);

module.exports = router;
