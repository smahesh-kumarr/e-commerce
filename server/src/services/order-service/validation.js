const { z } = require('zod');

const objectIdRegex = /^[a-fA-F0-9]{24}$/;

const createOrderSchema = {
  body: z.object({
    shippingAddress: z.object({
      fullName: z.string().trim().min(2, 'Full name is required').max(100),
      street: z.string().trim().min(3, 'Street address is required').max(200),
      city: z.string().trim().min(2, 'City is required').max(100),
      state: z.string().trim().min(2, 'State/Province is required').max(100),
      postalCode: z.string().trim().min(3, 'Postal code is required').max(20),
      country: z.string().trim().min(2, 'Country is required').max(100),
    }),
    idempotencyKey: z.string().trim().min(4).max(128).optional(),
  }),
};

const orderIdSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid order ID'),
  }),
};

const updateOrderStatusSchema = {
  params: orderIdSchema.params,
  body: z.object({
    status: z.enum(['PAID', 'SHIPPED', 'DELIVERED', 'FAILED']),
    note: z.string().trim().max(300).optional(),
  }),
};

module.exports = {
  createOrderSchema,
  orderIdSchema,
  updateOrderStatusSchema,
};
