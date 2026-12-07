const { z } = require('zod');

const objectIdRegex = /^[a-fA-F0-9]{24}$/;

const cardPaymentSchema = z.object({
  method: z.literal('CARD').optional().default('CARD'),
  orderId: z.string().regex(objectIdRegex, 'Invalid order ID'),
  cardholderName: z.string().trim().min(2, 'Cardholder name is required').max(100),
  cardNumber: z
    .string()
    .transform((val) => val.replace(/\s+/g, ''))
    .refine((val) => /^\d{13,19}$/.test(val), 'Card number must be 13 to 19 digits'),
  expiry: z
    .string()
    .trim()
    .regex(/^(0[1-9]|1[0-2])\/\d{2}$/, 'Expiry must be in MM/YY format'),
  cvc: z
    .string()
    .trim()
    .regex(/^\d{3,4}$/, 'CVC must be 3 or 4 digits'),
  idempotencyKey: z.string().trim().min(4).max(128).optional(),
});

const qrPaymentSchema = z.object({
  method: z.literal('QR'),
  orderId: z.string().regex(objectIdRegex, 'Invalid order ID'),
  qrReference: z.string().trim().max(256).optional(),
  outcome: z.enum(['AUTO', 'SUCCESS', 'FAIL']).optional().default('AUTO'),
  idempotencyKey: z.string().trim().min(4).max(128).optional(),
});

const simulatePaymentSchema = {
  body: z.union([qrPaymentSchema, cardPaymentSchema]),
};

module.exports = {
  simulatePaymentSchema,
};
