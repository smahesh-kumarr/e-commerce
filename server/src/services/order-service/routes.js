const express = require('express');
const controller = require('./controller');
const validate = require('../../shared/middleware/validate');
const { authenticate, requireAdmin } = require('../../shared/middleware/auth');
const {
  createOrderSchema,
  orderIdSchema,
  updateOrderStatusSchema,
} = require('./validation');

const router = express.Router();

router.use(authenticate);

router.post('/', validate(createOrderSchema), controller.createOrder);
router.get('/', controller.listMyOrders);
router.get('/admin/all', requireAdmin, controller.listAllOrders);
router.get('/:id', validate(orderIdSchema), controller.getOrderById);
router.patch('/:id/status', requireAdmin, validate(updateOrderStatusSchema), controller.updateOrderStatus);

module.exports = router;
