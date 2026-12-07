const paymentService = require('./service');
const { sendSuccess } = require('../../shared/response');

const simulate = async (req, res, next) => {
  try {
    const headerKey = req.headers['idempotency-key'];
    const idempotencyKey =
      (typeof headerKey === 'string' && headerKey.trim()) || req.body.idempotencyKey;

    const result = await paymentService.simulatePayment(req.user, {
      ...req.body,
      idempotencyKey,
    });

    return sendSuccess(res, result, 200);
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  simulate,
};
