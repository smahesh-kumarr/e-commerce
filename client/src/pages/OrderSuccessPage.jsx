import { useEffect, useState } from 'react';
import { useParams, useLocation, useNavigate, Link } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  RefreshCw,
  ArrowRight,
  Package,
  QrCode,
  CreditCard,
} from 'lucide-react';
import { motion } from 'framer-motion';
import Navbar from '../components/Navbar';
import PageTransition from '../components/PageTransition';
import StatusBadge from '../components/StatusBadge';
import QrPaymentPanel from '../components/QrPaymentPanel';
import { orderApi } from '../services/api';
import { formatCurrency, formatCardNumberInput, formatExpiryInput, generateUuid } from '../utils/format';

export default function OrderSuccessPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const paymentResult = location.state?.paymentResult;
  const [order, setOrder] = useState(paymentResult?.order || null);
  const [loading, setLoading] = useState(!paymentResult?.order);
  const [error, setError] = useState('');

  const [retryMethod, setRetryMethod] = useState('QR');
  const [retryQrOutcome, setRetryQrOutcome] = useState('SUCCESS');
  const [retryCard, setRetryCard] = useState({
    cardholderName: paymentResult?.order?.shippingAddress?.fullName || 'Jordan Taylor',
    cardNumber: '4242 4242 4242 4242',
    expiry: '12/28',
    cvc: '424',
  });

  useEffect(() => {
    let active = true;
    const loadOrder = async () => {
      try {
        const data = await orderApi.getById(id);
        if (active) setOrder(data.order);
      } catch (err) {
        if (active && !order) setError(err.message || 'Order not found');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadOrder();
    return () => {
      active = false;
    };
  }, [id]);

  const handleRetryPayment = (e) => {
    e.preventDefault();
    const paymentDetails =
      retryMethod === 'QR'
        ? {
            method: 'QR',
            qrReference: `fastkart@upi|${order.total}`,
            outcome: retryQrOutcome,
          }
        : {
            method: 'CARD',
            ...retryCard,
          };

    navigate('/payment-processing', {
      state: {
        existingOrderId: order.id,
        paymentDetails,
        paymentIdempotencyKey: `pay-retry-${generateUuid()}`,
      },
    });
  };

  const isFailed = order?.status === 'FAILED' || order?.status === 'PENDING';

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#0A0A0A]">
      <Navbar />

      <PageTransition>
        <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
          {loading ? (
            <div className="rounded-2xl border border-neutral-200 bg-white p-12 text-center dark:border-neutral-800 dark:bg-neutral-900">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 border-t-[#4F46E5]" />
              <p className="mt-4 text-sm text-neutral-500">Loading order confirmation...</p>
            </div>
          ) : error || !order ? (
            <div className="rounded-2xl border border-neutral-200 bg-white p-12 text-center dark:border-neutral-800 dark:bg-neutral-900">
              <h1 className="text-xl font-bold">Order not found</h1>
              <p className="mt-2 text-sm text-neutral-500">{error}</p>
              <Link
                to="/"
                className="mt-6 inline-block rounded-xl bg-[#0A0A0A] px-5 py-2.5 text-sm font-semibold text-white dark:bg-white dark:text-[#0A0A0A]"
              >
                Back to Store
              </Link>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-10 dark:border-neutral-800 dark:bg-neutral-900/70"
            >
              {/* Status Header */}
              <div className="flex flex-col items-center text-center">
                {isFailed ? (
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
                    <XCircle className="h-8 w-8" />
                  </div>
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                )}

                <div className="mt-4">
                  <StatusBadge status={order.status} />
                </div>

                <h1 className="mt-4 text-3xl font-extrabold tracking-tight">
                  {isFailed ? 'Payment Declined' : 'Order Confirmed'}
                </h1>

                <p className="mt-2 max-w-md text-sm text-neutral-500 dark:text-neutral-400">
                  {isFailed
                    ? order.paymentMeta?.failureReason ||
                      paymentResult?.message ||
                      'Your payment was declined by the simulated gateway. Retry below with UPI QR or a card.'
                    : 'Thank you for your purchase. Your order has been authorized and queued for fulfillment.'}
                </p>
              </div>

              {/* Reference IDs */}
              <div className="mt-8 grid gap-4 rounded-2xl border border-neutral-200 bg-[#FAFAFA] p-4 sm:grid-cols-2 dark:border-neutral-800 dark:bg-neutral-950/50">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                    Order ID
                  </p>
                  <p className="mt-1 font-mono text-sm font-semibold">{order.orderNumber}</p>
                  <p className="font-mono text-[11px] text-neutral-400">{order.id}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                    Transaction ID
                  </p>
                  <p className="mt-1 font-mono text-sm font-semibold">
                    {order.transactionId || 'Pending'}
                  </p>
                  {order.paymentMeta?.paymentMethod === 'QR' ? (
                    <p className="text-[11px] text-neutral-400">Paid via UPI QR</p>
                  ) : (
                    order.paymentMeta?.cardLast4 && (
                      <p className="text-[11px] text-neutral-400">
                        {order.paymentMeta.cardBrand} ending in {order.paymentMeta.cardLast4}
                      </p>
                    )
                  )}
                </div>
              </div>

              {/* Retry Payment Section on Failure */}
              {isFailed && (
                <form
                  onSubmit={handleRetryPayment}
                  className="mt-8 rounded-2xl border border-rose-200 bg-rose-50/40 p-6 dark:border-rose-900/40 dark:bg-rose-950/20"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-bold">Retry Payment</h2>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setRetryMethod('QR')}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                          retryMethod === 'QR'
                            ? 'bg-[#4F46E5] text-white'
                            : 'bg-white text-neutral-600 dark:bg-neutral-900 dark:text-neutral-300'
                        }`}
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        QR (UPI)
                      </button>
                      <button
                        type="button"
                        onClick={() => setRetryMethod('CARD')}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                          retryMethod === 'CARD'
                            ? 'bg-[#4F46E5] text-white'
                            : 'bg-white text-neutral-600 dark:bg-neutral-900 dark:text-neutral-300'
                        }`}
                      >
                        <CreditCard className="h-3.5 w-3.5" />
                        Card
                      </button>
                    </div>
                  </div>

                  {retryMethod === 'QR' ? (
                    <div className="mt-4">
                      <QrPaymentPanel
                        amount={order.total}
                        reference={order.orderNumber}
                        outcome={retryQrOutcome}
                        onOutcomeChange={setRetryQrOutcome}
                      />
                    </div>
                  ) : (
                    <>
                      <div className="mt-3 flex justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            setRetryCard({ ...retryCard, cardNumber: '4242 4242 4242 4242' })
                          }
                          className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-[#4F46E5] shadow-sm dark:bg-neutral-900"
                        >
                          Use Test Card 4242
                        </button>
                      </div>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <input
                          type="text"
                          required
                          value={retryCard.cardNumber}
                          onChange={(e) =>
                            setRetryCard({
                              ...retryCard,
                              cardNumber: formatCardNumberInput(e.target.value),
                            })
                          }
                          placeholder="4242 4242 4242 4242"
                          className="focus-ring rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 font-mono text-sm dark:border-neutral-800 dark:bg-neutral-900 sm:col-span-2"
                        />
                        <input
                          type="text"
                          required
                          value={retryCard.expiry}
                          onChange={(e) =>
                            setRetryCard({
                              ...retryCard,
                              expiry: formatExpiryInput(e.target.value),
                            })
                          }
                          placeholder="MM/YY"
                          className="focus-ring rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 font-mono text-sm dark:border-neutral-800 dark:bg-neutral-900"
                        />
                        <input
                          type="text"
                          required
                          maxLength={4}
                          value={retryCard.cvc}
                          onChange={(e) =>
                            setRetryCard({
                              ...retryCard,
                              cvc: e.target.value.replace(/\D/g, '').slice(0, 4),
                            })
                          }
                          placeholder="CVC"
                          className="focus-ring rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 font-mono text-sm dark:border-neutral-800 dark:bg-neutral-900"
                        />
                      </div>
                    </>
                  )}

                  <button
                    type="submit"
                    className="focus-ring mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-5 py-3 text-sm font-semibold text-white transition duration-150 hover:bg-[#4338CA]"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Retry Payment · {formatCurrency(order.total)}
                  </button>
                </form>
              )}

              {/* Items */}
              <div className="mt-8 border-t border-neutral-200 pt-6 dark:border-neutral-800">
                <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-500">
                  Items ({order.items.length})
                </h2>
                <ul className="mt-4 space-y-3">
                  {order.items.map((item) => (
                    <li key={item.productId} className="flex items-center gap-4">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-14 w-14 rounded-xl object-cover bg-neutral-100 dark:bg-neutral-800"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{item.name}</p>
                        <p className="text-xs text-neutral-500">
                          {formatCurrency(item.price)} × {item.quantity}
                        </p>
                      </div>
                      <span className="text-sm font-semibold">
                        {formatCurrency(item.lineTotal)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 space-y-2 border-t border-neutral-200 pt-4 text-sm dark:border-neutral-800">
                  <div className="flex justify-between text-neutral-500">
                    <span>Subtotal</span>
                    <span>{formatCurrency(order.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-neutral-500">
                    <span>Tax</span>
                    <span>{formatCurrency(order.tax)}</span>
                  </div>
                  <div className="flex justify-between text-neutral-500">
                    <span>Shipping</span>
                    <span>{order.shipping === 0 ? 'Free' : formatCurrency(order.shipping)}</span>
                  </div>
                  <div className="flex justify-between pt-2 text-lg font-extrabold">
                    <span>Total</span>
                    <span>{formatCurrency(order.total)}</span>
                  </div>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 pt-6 dark:border-neutral-800">
                <Link
                  to={`/orders/${order.id}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 px-5 py-2.5 text-sm font-semibold transition duration-150 hover:bg-neutral-100 dark:border-neutral-800 dark:hover:bg-neutral-800"
                >
                  <Package className="h-4 w-4" />
                  Track Order Timeline
                </Link>
                <Link
                  to="/"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0A0A0A] px-5 py-2.5 text-sm font-semibold text-white transition duration-150 hover:bg-neutral-800 dark:bg-white dark:text-[#0A0A0A]"
                >
                  Continue Shopping
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </motion.div>
          )}
        </main>
      </PageTransition>
    </div>
  );
}
