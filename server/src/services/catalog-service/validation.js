const { z } = require('zod');

const categoriesEnum = z.enum(['electronics', 'fashion', 'home', 'accessories']);
const objectIdRegex = /^[a-fA-F0-9]{24}$/;

const listProductsSchema = {
  query: z.object({
    search: z.string().trim().optional(),
    q: z.string().trim().optional(),
    category: z.enum(['all', 'electronics', 'fashion', 'home', 'accessories']).optional(),
    sort: z.enum(['newest', 'price_asc', 'price_desc', 'name_asc', 'rating']).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(48).default(12),
  }),
};

const productIdSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid product ID'),
  }),
};

const createProductSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(140),
    description: z.string().trim().min(5).max(2000),
    price: z.coerce.number().positive('Price must be greater than 0'),
    category: categoriesEnum,
    image: z.string().trim().url('Valid image URL is required'),
    stock: z.coerce.number().int().min(0),
    rating: z.coerce.number().min(0).max(5).optional(),
    reviewCount: z.coerce.number().int().min(0).optional(),
    sku: z.string().trim().min(2).max(40).optional(),
    featured: z.boolean().optional(),
  }),
};

const updateProductSchema = {
  params: productIdSchema.params,
  body: createProductSchema.body.partial().refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field is required to update',
  }),
};

module.exports = {
  listProductsSchema,
  productIdSchema,
  createProductSchema,
  updateProductSchema,
};
