const express = require('express');
const controller = require('./controller');
const validate = require('../../shared/middleware/validate');
const { authenticate } = require('../../shared/middleware/auth');
const {
  addItemSchema,
  updateItemSchema,
  removeItemSchema,
} = require('./validation');

const router = express.Router();

router.use(authenticate);

router.get('/', controller.getCart);
router.post('/items', validate(addItemSchema), controller.addItem);
router.put('/items/:productId', validate(updateItemSchema), controller.updateItem);
router.patch('/items/:productId', validate(updateItemSchema), controller.updateItem);
router.delete('/items/:productId', validate(removeItemSchema), controller.removeItem);
router.delete('/', controller.clearCart);

module.exports = router;
