const orderService = require('./service');
const { sendSuccess } = require('../../shared/response');

const createOrder = async (req, res, next) => {
  try {
    const headerKey = req.headers['idempotency-key'];
    const idempotencyKey =
      (typeof headerKey === 'string' && headerKey.trim()) || req.body.idempotencyKey;

    const { order, idempotentReplay } = await orderService.createOrderFromCart(req.user, {
      shippingAddress: req.body.shippingAddress,
      idempotencyKey,
    });

    return sendSuccess(res, { order, idempotentReplay }, idempotentReplay ? 200 : 201);
  } catch (err) {
    return next(err);
  }
};

const listMyOrders = async (req, res, next) => {
  try {
    const orders = await orderService.listMyOrders(req.user.id);
    return sendSuccess(res, { orders }, 200);
  } catch (err) {
    return next(err);
  }
};

const listAllOrders = async (req, res, next) => {
  try {
    const orders = await orderService.listAllOrders();
    return sendSuccess(res, { orders }, 200);
  } catch (err) {
    return next(err);
  }
};

const getOrderById = async (req, res, next) => {
  try {
    const order = await orderService.getOrderById(req.params.id, req.user);
    return sendSuccess(res, { order }, 200);
  } catch (err) {
    return next(err);
  }
};

const updateOrderStatus = async (req, res, next) => {
  try {
    const order = await orderService.updateOrderStatus(req.params.id, req.body);
    return sendSuccess(res, { order }, 200);
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  createOrder,
  listMyOrders,
  listAllOrders,
  getOrderById,
  updateOrderStatus,
};
