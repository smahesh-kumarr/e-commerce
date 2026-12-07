const express = require('express');
const controller = require('./controller');
const validate = require('../../shared/middleware/validate');
const { authenticate, requireAdmin } = require('../../shared/middleware/auth');
const {
  listProductsSchema,
  productIdSchema,
  createProductSchema,
  updateProductSchema,
} = require('./validation');

const router = express.Router();

router.get('/', validate(listProductsSchema), controller.list);
router.get('/:id', validate(productIdSchema), controller.getById);
router.post('/', authenticate, requireAdmin, validate(createProductSchema), controller.create);
router.put('/:id', authenticate, requireAdmin, validate(updateProductSchema), controller.update);
router.delete('/:id', authenticate, requireAdmin, validate(productIdSchema), controller.remove);

module.exports = router;
