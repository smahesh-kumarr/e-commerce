const { z } = require('zod');

const objectIdRegex = /^[a-fA-F0-9]{24}$/;

const addItemSchema = {
  body: z.object({
    productId: z.string().regex(objectIdRegex, 'Invalid product ID'),
    quantity: z.coerce.number().int().min(1).max(99).default(1),
  }),
};

const updateItemSchema = {
  params: z.object({
    productId: z.string().regex(objectIdRegex, 'Invalid product ID'),
  }),
  body: z.object({
    quantity: z.coerce.number().int().min(0).max(99),
  }),
};

const removeItemSchema = {
  params: z.object({
    productId: z.string().regex(objectIdRegex, 'Invalid product ID'),
  }),
};

module.exports = {
  addItemSchema,
  updateItemSchema,
  removeItemSchema,
};
