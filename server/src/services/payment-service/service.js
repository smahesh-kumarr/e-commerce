const crypto = require('crypto');
const PaymentTransaction = require('./model');
const orderService = require('../order-service/service');
const config = require('../../shared/config');

const TEST_CARD_SUCCESS = '4242424242424242';
const TEST_CARD_FAIL = '4000000000000002';

const CARD_FAILURE_REASONS = [
  'Insufficient funds in account',
  'Card issuer declined authorization',
  'Temporary payment gateway timeout',
];

const QR_FAILURE_REASONS = [
  'UPI app authorization timed out',
  'Bank UPI switch temporarily unavailable',
  'UPI transaction declined by remitter bank',
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const detectCardBrand = (digits) => {
  if (digits.startsWith('4')) return 'Visa';
  if (/^5[1-5]/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'Amex';
  if (digits.startsWith('6')) return 'Discover';
  return 'Card';
};

const evaluateCardOutcome = (digits) => {
  if (digits === TEST_CARD_SUCCESS) {
    return { approved: true, reason: null };
  }
  if (digits === TEST_CARD_FAIL) {
    return { approved: false, reason: 'Test card configured to always decline' };
  }
  const approved = Math.random() < 0.85;
  const reason = approved
    ? null
    : CARD_FAILURE_REASONS[Math.floor(Math.random() * CARD_FAILURE_REASONS.length)];
  return { approved, reason };
};

const evaluateQrOutcome = (outcome = 'AUTO') => {
  if (outcome === 'SUCCESS') {
    return { approved: true, reason: null };
  }
  if (outcome === 'FAIL') {
    return { approved: false, reason: 'Simulated UPI QR payment declined' };
  }
  const approved = Math.random() < 0.85;
  const reason = approved
    ? null
    : QR_FAILURE_REASONS[Math.floor(Math.random() * QR_FAILURE_REASONS.length)];
  return { approved, reason };
};

const simulatePayment = async (user, payload) => {
  const { orderId, method = 'CARD', cardNumber, outcome, idempotencyKey } = payload;

  if (idempotencyKey) {
    const existingTx = await PaymentTransaction.findOne({
      userId: user.id,
      idempotencyKey,
    });
    if (existingTx) {
      const existingOrder = await orderService.getOrderById(existingTx.orderId.toString(), user);
      return {
        approved: existingTx.status === 'SUCCEEDED',
        status: existingTx.status,
        paymentMethod: existingTx.paymentMethod || 'CARD',
        transactionId: existingTx.transactionId,
        cardLast4: existingTx.cardLast4,
        cardBrand: existingTx.cardBrand,
        message:
          existingTx.status === 'SUCCEEDED'
            ? 'Payment approved'
            : existingTx.failureReason || 'Payment declined',
        order: existingOrder,
        idempotentReplay: true,
      };
    }
  }

  const order = await orderService.getOrderForPayment(orderId, user.id);

  const isQr = method === 'QR';
  const cardLast4 = isQr ? null : cardNumber.slice(-4);
  const cardBrand = isQr ? 'UPI QR' : detectCardBrand(cardNumber);

  await sleep(config.paymentSimulationDelayMs);

  const { approved, reason } = isQr
    ? evaluateQrOutcome(outcome)
    : evaluateCardOutcome(cardNumber);

  const transactionId = `TXN-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;

  let updatedOrder;
  if (approved) {
    updatedOrder = await orderService.markOrderPaid(order.id, {
      transactionId,
      paymentMethod: isQr ? 'QR' : 'CARD',
      cardLast4,
      cardBrand,
    });
  } else {
    updatedOrder = await orderService.markOrderFailed(order.id, {
      transactionId,
      paymentMethod: isQr ? 'QR' : 'CARD',
      cardLast4,
      cardBrand,
      reason,
    });
  }

  const tx = await PaymentTransaction.create({
    transactionId,
    orderId: order.id,
    userId: user.id,
    amount: order.total,
    currency: 'INR',
    paymentMethod: isQr ? 'QR' : 'CARD',
    status: approved ? 'SUCCEEDED' : 'FAILED',
    cardLast4,
    cardBrand,
    failureReason: reason,
    idempotencyKey: idempotencyKey || null,
  });

  return {
    approved,
    status: tx.status,
    paymentMethod: tx.paymentMethod,
    transactionId: tx.transactionId,
    cardLast4: tx.cardLast4,
    cardBrand: tx.cardBrand,
    message: approved ? 'Payment approved' : reason,
    order: updatedOrder,
    idempotentReplay: false,
  };
};

module.exports = {
  simulatePayment,
};
