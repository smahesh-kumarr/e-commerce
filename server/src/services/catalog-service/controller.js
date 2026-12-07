const catalogService = require('./service');
const { sendSuccess } = require('../../shared/response');

const list = async (req, res, next) => {
  try {
    const result = await catalogService.listProducts(req.query);
    return sendSuccess(res, result, 200);
  } catch (err) {
    return next(err);
  }
};

const getById = async (req, res, next) => {
  try {
    const product = await catalogService.getProductById(req.params.id);
    return sendSuccess(res, { product }, 200);
  } catch (err) {
    return next(err);
  }
};

const create = async (req, res, next) => {
  try {
    const product = await catalogService.createProduct(req.body);
    return sendSuccess(res, { product }, 201);
  } catch (err) {
    return next(err);
  }
};

const update = async (req, res, next) => {
  try {
    const product = await catalogService.updateProduct(req.params.id, req.body);
    return sendSuccess(res, { product }, 200);
  } catch (err) {
    return next(err);
  }
};

const remove = async (req, res, next) => {
  try {
    const result = await catalogService.deleteProduct(req.params.id);
    return sendSuccess(res, result, 200);
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  list,
  getById,
  create,
  update,
  remove,
};
