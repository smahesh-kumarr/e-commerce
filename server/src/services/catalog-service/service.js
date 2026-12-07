const { Product } = require('./model');
const { NotFoundError, BadRequestError } = require('../../shared/errors');

const SORT_MAP = {
  newest: { createdAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  name_asc: { name: 1 },
  rating: { rating: -1, reviewCount: -1 },
};

const listProducts = async ({ search, q, category, sort = 'newest', page = 1, limit = 12 }) => {
  const filter = {};
  const term = (search || q || '').trim();

  if (term) {
    const regex = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { description: regex }, { category: regex }];
  }

  if (category && category !== 'all') {
    filter.category = category;
  }

  const sortOrder = SORT_MAP[sort] || SORT_MAP.newest;
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Product.find(filter).sort(sortOrder).skip(skip).limit(limit),
    Product.countDocuments(filter),
  ]);

  return {
    items: items.map((doc) => doc.toJSON()),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

const getProductById = async (id) => {
  const product = await Product.findById(id);
  if (!product) {
    throw new NotFoundError('Product not found', 'PRODUCT_NOT_FOUND');
  }
  return product.toJSON();
};

const getProductsByIds = async (ids) => {
  const products = await Product.find({ _id: { $in: ids } });
  return products.map((doc) => doc.toJSON());
};

const decrementStock = async (items) => {
  const decremented = [];
  try {
    for (const item of items) {
      const updated = await Product.findOneAndUpdate(
        { _id: item.productId, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        { new: true }
      );
      if (!updated) {
        throw new BadRequestError(
          `Insufficient stock for product "${item.name || item.productId}"`,
          'INSUFFICIENT_STOCK'
        );
      }
      decremented.push({ productId: item.productId, quantity: item.quantity });
    }
  } catch (err) {
    // Roll back any stock decrements from this batch if an item failed
    await Promise.all(
      decremented.map((entry) =>
        Product.updateOne({ _id: entry.productId }, { $inc: { stock: entry.quantity } })
      )
    );
    throw err;
  }
};

const createProduct = async (payload) => {
  const product = await Product.create(payload);
  return product.toJSON();
};

const updateProduct = async (id, payload) => {
  const product = await Product.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  });
  if (!product) {
    throw new NotFoundError('Product not found', 'PRODUCT_NOT_FOUND');
  }
  return product.toJSON();
};

const deleteProduct = async (id) => {
  const product = await Product.findByIdAndDelete(id);
  if (!product) {
    throw new NotFoundError('Product not found', 'PRODUCT_NOT_FOUND');
  }
  return { deleted: true, id };
};

module.exports = {
  listProducts,
  getProductById,
  getProductsByIds,
  decrementStock,
  createProduct,
  updateProduct,
  deleteProduct,
};
