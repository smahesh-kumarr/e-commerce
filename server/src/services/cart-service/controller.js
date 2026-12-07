const cartService = require('./service');
const { sendSuccess } = require('../../shared/response');

const getCart = async (req, res, next) => {
  try {
    const cart = await cartService.getCart(req.user.id);
    return sendSuccess(res, { cart }, 200);
  } catch (err) {
    return next(err);
  }
};

const addItem = async (req, res, next) => {
  try {
    const cart = await cartService.addItem(req.user.id, req.body);
    return sendSuccess(res, { cart }, 200);
  } catch (err) {
    return next(err);
  }
};

const updateItem = async (req, res, next) => {
  try {
    const cart = await cartService.updateItemQuantity(
      req.user.id,
      req.params.productId,
      req.body.quantity
    );
    return sendSuccess(res, { cart }, 200);
  } catch (err) {
    return next(err);
  }
};

const removeItem = async (req, res, next) => {
  try {
    const cart = await cartService.removeItem(req.user.id, req.params.productId);
    return sendSuccess(res, { cart }, 200);
  } catch (err) {
    return next(err);
  }
};

const clearCart = async (req, res, next) => {
  try {
    const cart = await cartService.clearCart(req.user.id);
    return sendSuccess(res, { cart }, 200);
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getCart,
  addItem,
  updateItem,
  removeItem,
  clearCart,
};
