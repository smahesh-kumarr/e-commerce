const Cart = require('./model');
const catalogService = require('../catalog-service/service');
const { BadRequestError, NotFoundError } = require('../../shared/errors');

const TAX_RATE = 0.08;
const FREE_SHIPPING_THRESHOLD = 2000;
const FLAT_SHIPPING_FEE = 149;

const roundCurrency = (val) => Math.round(val * 100) / 100;

const hydrateCart = async (cartDoc) => {
  if (!cartDoc || cartDoc.items.length === 0) {
    return {
      items: [],
      itemCount: 0,
      summary: {
        subtotal: 0,
        tax: 0,
        shipping: 0,
        total: 0,
      },
    };
  }

  const productIds = cartDoc.items.map((item) => item.productId.toString());
  const products = await catalogService.getProductsByIds(productIds);
  const productMap = new Map(products.map((p) => [p.id, p]));

  const hydratedItems = [];
  for (const item of cartDoc.items) {
    const product = productMap.get(item.productId.toString());
    if (!product) {
      continue;
    }
    const lineTotal = roundCurrency(product.price * item.quantity);
    hydratedItems.push({
      productId: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      category: product.category,
      stock: product.stock,
      quantity: item.quantity,
      lineTotal,
    });
  }

  const subtotal = roundCurrency(
    hydratedItems.reduce((sum, item) => sum + item.lineTotal, 0)
  );
  const tax = roundCurrency(subtotal * TAX_RATE);
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_FEE;
  const total = roundCurrency(subtotal + tax + shipping);
  const itemCount = hydratedItems.reduce((sum, item) => sum + item.quantity, 0);

  return {
    items: hydratedItems,
    itemCount,
    summary: {
      subtotal,
      tax,
      shipping,
      total,
    },
  };
};

const getOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ userId });
  if (!cart) {
    cart = await Cart.create({ userId, items: [] });
  }
  return cart;
};

const getCart = async (userId) => {
  const cart = await getOrCreateCart(userId);
  return hydrateCart(cart);
};

const addItem = async (userId, { productId, quantity }) => {
  const product = await catalogService.getProductById(productId);
  if (product.stock < 1) {
    throw new BadRequestError('Product is currently out of stock', 'OUT_OF_STOCK');
  }

  const cart = await getOrCreateCart(userId);
  const existingIndex = cart.items.findIndex(
    (item) => item.productId.toString() === productId
  );

  const currentQty = existingIndex >= 0 ? cart.items[existingIndex].quantity : 0;
  const nextQty = currentQty + quantity;

  if (nextQty > product.stock) {
    throw new BadRequestError(
      `Only ${product.stock} unit(s) available in stock`,
      'INSUFFICIENT_STOCK'
    );
  }

  if (existingIndex >= 0) {
    cart.items[existingIndex].quantity = nextQty;
  } else {
    cart.items.push({ productId, quantity });
  }

  await cart.save();
  return hydrateCart(cart);
};

const updateItemQuantity = async (userId, productId, quantity) => {
  const cart = await getOrCreateCart(userId);
  const existingIndex = cart.items.findIndex(
    (item) => item.productId.toString() === productId
  );

  if (existingIndex < 0) {
    throw new NotFoundError('Item not found in cart', 'CART_ITEM_NOT_FOUND');
  }

  if (quantity === 0) {
    cart.items.splice(existingIndex, 1);
  } else {
    const product = await catalogService.getProductById(productId);
    if (quantity > product.stock) {
      throw new BadRequestError(
        `Only ${product.stock} unit(s) available in stock`,
        'INSUFFICIENT_STOCK'
      );
    }
    cart.items[existingIndex].quantity = quantity;
  }

  await cart.save();
  return hydrateCart(cart);
};

const removeItem = async (userId, productId) => {
  const cart = await getOrCreateCart(userId);
  cart.items = cart.items.filter((item) => item.productId.toString() !== productId);
  await cart.save();
  return hydrateCart(cart);
};

const clearCart = async (userId) => {
  const cart = await getOrCreateCart(userId);
  cart.items = [];
  await cart.save();
  return hydrateCart(cart);
};

module.exports = {
  getCart,
  addItem,
  updateItemQuantity,
  removeItem,
  clearCart,
};
