const crypto = require('crypto');
const { Order } = require('./model');
const cartService = require('../cart-service/service');
const catalogService = require('../catalog-service/service');
const {
  BadRequestError,
  NotFoundError,
  ForbiddenError,
} = require('../../shared/errors');

const ALLOWED_TRANSITIONS = {
  PENDING: ['PAID', 'FAILED'],
  FAILED: ['PAID', 'FAILED'],
  PAID: ['SHIPPED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
};

const generateOrderNumber = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ORD-${datePart}-${randPart}`;
};

const createOrderFromCart = async (user, { shippingAddress, idempotencyKey }) => {
  if (idempotencyKey) {
    const existingOrder = await Order.findOne({
      userId: user.id,
      idempotencyKey,
    });
    if (existingOrder) {
      return { order: existingOrder.toJSON(), idempotentReplay: true };
    }
  }

  const cart = await cartService.getCart(user.id);
  if (!cart.items || cart.items.length === 0) {
    throw new BadRequestError('Cannot create an order from an empty cart', 'EMPTY_CART');
  }

  for (const item of cart.items) {
    if (item.quantity > item.stock) {
      throw new BadRequestError(
        `Insufficient stock for "${item.name}". Available: ${item.stock}`,
        'INSUFFICIENT_STOCK'
      );
    }
  }

  const snapshotItems = cart.items.map((item) => ({
    productId: item.productId,
    name: item.name,
    price: item.price,
    image: item.image,
    quantity: item.quantity,
    lineTotal: item.lineTotal,
  }));

  try {
    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      userId: user.id,
      userEmail: user.email,
      userName: user.name,
      items: snapshotItems,
      shippingAddress,
      subtotal: cart.summary.subtotal,
      tax: cart.summary.tax,
      shipping: cart.summary.shipping,
      total: cart.summary.total,
      status: 'PENDING',
      statusHistory: [
        {
          status: 'PENDING',
          note: 'Order created and awaiting payment',
          timestamp: new Date(),
        },
      ],
      idempotencyKey: idempotencyKey || null,
    });

    await cartService.clearCart(user.id);

    return { order: order.toJSON(), idempotentReplay: false };
  } catch (err) {
    if (err.code === 11000 && idempotencyKey) {
      const replay = await Order.findOne({ userId: user.id, idempotencyKey });
      if (replay) {
        return { order: replay.toJSON(), idempotentReplay: true };
      }
    }
    throw err;
  }
};

const listMyOrders = async (userId) => {
  const orders = await Order.find({ userId }).sort({ createdAt: -1 });
  return orders.map((doc) => doc.toJSON());
};

const listAllOrders = async () => {
  const orders = await Order.find({}).sort({ createdAt: -1 });
  return orders.map((doc) => doc.toJSON());
};

const getOrderById = async (orderId, user) => {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new NotFoundError('Order not found', 'ORDER_NOT_FOUND');
  }
  if (user.role !== 'admin' && order.userId.toString() !== user.id) {
    throw new ForbiddenError('You do not have permission to view this order');
  }
  return order.toJSON();
};

const getOrderForPayment = async (orderId, userId) => {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new NotFoundError('Order not found', 'ORDER_NOT_FOUND');
  }
  if (order.userId.toString() !== userId) {
    throw new ForbiddenError('You do not have permission to pay for this order');
  }
  if (order.status === 'PAID' || order.status === 'SHIPPED' || order.status === 'DELIVERED') {
    throw new BadRequestError('Order has already been paid', 'ORDER_ALREADY_PAID');
  }
  return order.toJSON();
};

const markOrderPaid = async (orderId, { transactionId, paymentMethod = 'CARD', cardLast4, cardBrand }) => {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new NotFoundError('Order not found', 'ORDER_NOT_FOUND');
  }

  if (!ALLOWED_TRANSITIONS[order.status].includes('PAID')) {
    throw new BadRequestError(`Cannot transition order from ${order.status} to PAID`, 'INVALID_STATUS_TRANSITION');
  }

  await catalogService.decrementStock(
    order.items.map((i) => ({
      productId: i.productId.toString(),
      quantity: i.quantity,
      name: i.name,
    }))
  );

  order.status = 'PAID';
  order.transactionId = transactionId;
  order.paymentMeta = {
    paymentMethod,
    cardLast4: cardLast4 || null,
    cardBrand: cardBrand || null,
    failureReason: null,
  };
  order.statusHistory.push({
    status: 'PAID',
    note: `Payment authorized via ${paymentMethod === 'QR' ? 'UPI QR' : 'Card'} (Transaction ${transactionId})`,
    timestamp: new Date(),
  });

  await order.save();
  return order.toJSON();
};

const markOrderFailed = async (orderId, { transactionId, paymentMethod = 'CARD', cardLast4, cardBrand, reason }) => {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new NotFoundError('Order not found', 'ORDER_NOT_FOUND');
  }

  if (!ALLOWED_TRANSITIONS[order.status].includes('FAILED')) {
    throw new BadRequestError(`Cannot transition order from ${order.status} to FAILED`, 'INVALID_STATUS_TRANSITION');
  }

  order.status = 'FAILED';
  order.transactionId = transactionId || order.transactionId;
  order.paymentMeta = {
    paymentMethod,
    cardLast4: cardLast4 || null,
    cardBrand: cardBrand || null,
    failureReason: reason || 'Payment declined by issuer',
  };
  order.statusHistory.push({
    status: 'FAILED',
    note: reason || 'Payment declined by issuer',
    timestamp: new Date(),
  });

  await order.save();
  return order.toJSON();
};

const updateOrderStatus = async (orderId, { status, note }) => {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new NotFoundError('Order not found', 'ORDER_NOT_FOUND');
  }

  const allowed = ALLOWED_TRANSITIONS[order.status] || [];
  if (!allowed.includes(status)) {
    throw new BadRequestError(
      `Invalid status transition from ${order.status} to ${status}`,
      'INVALID_STATUS_TRANSITION'
    );
  }

  order.status = status;
  order.statusHistory.push({
    status,
    note: note || `Order status updated to ${status}`,
    timestamp: new Date(),
  });

  await order.save();
  return order.toJSON();
};

module.exports = {
  createOrderFromCart,
  listMyOrders,
  listAllOrders,
  getOrderById,
  getOrderForPayment,
  markOrderPaid,
  markOrderFailed,
  updateOrderStatus,
};
