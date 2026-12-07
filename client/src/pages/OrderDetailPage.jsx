import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock, Truck, PackageCheck, AlertTriangle } from 'lucide-react';
import Navbar from '../components/Navbar';
import PageTransition from '../components/PageTransition';
import StatusBadge from '../components/StatusBadge';
import { orderApi } from '../services/api';
import { formatCurrency, formatDate } from '../utils/format';

const TIMELINE_STEPS = [
  { key: 'PENDING', label: 'Order Placed', icon: Clock },
  { key: 'PAID', label: 'Payment Authorized', icon: CheckCircle2 },
  { key: 'SHIPPED', label: 'In Transit', icon: Truck },
  { key: 'DELIVERED', label: 'Delivered', icon: PackageCheck },
];

export default function OrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = await orderApi.getById(id);
        if (active) setOrder(data.order);
      } catch (err) {
        if (active) setError(err.message || 'Order not found');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [id]);

  const currentStageIndex = order
    ? TIMELINE_STEPS.findIndex((s) => s.key === order.status)
    : -1;

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#0A0A0A]">
      <Navbar />

      <PageTransition>
        <main className="w-full px-4 py-10 sm:px-6 lg:px-10">
          <Link
            to="/orders"
            className="focus-ring inline-flex items-center gap-2 rounded-lg text-sm font-medium text-neutral-500 transition duration-150 hover:text-[#0A0A0A] dark:text-neutral-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Orders
          </Link>

          {loading ? (
            <div className="mt-8 h-64 animate-pulse rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900" />
          ) : error || !order ? (
            <div className="mt-8 rounded-2xl border border-neutral-200 bg-white p-10 text-center dark:border-neutral-800 dark:bg-neutral-900">
              <p className="font-semibold text-rose-600">{error}</p>
            </div>
          ) : (
            <div className="mt-6 space-y-6">
              {/* Header */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900/60">
                <div>
                  <div className="flex items-center gap-3">
                    <h1 className="font-mono text-xl font-extrabold">{order.orderNumber}</h1>
                    <StatusBadge status={order.status} />
                  </div>
                  <p className="mt-1 text-xs text-neutral-500">
                    Placed on {formatDate(order.createdAt)}
                  </p>
                </div>

                {(order.status === 'FAILED' || order.status === 'PENDING') && (
                  <Link
                    to={`/order-success/${order.id}`}
                    className="rounded-xl bg-[#4F46E5] px-4 py-2.5 text-xs font-semibold text-white transition duration-150 hover:bg-[#4338CA]"
                  >
                    Complete / Retry Payment
                  </Link>
                )}
              </div>

              {/* Visual Timeline */}
              <div className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900/60">
                <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-500">
                  Fulfillment Timeline
                </h2>

                {order.status === 'FAILED' ? (
                  <div className="mt-5 flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
                    <AlertTriangle className="h-5 w-5 shrink-0" />
                    <div>
                      <p className="font-semibold">Payment authorization failed</p>
                      <p className="text-xs opacity-90">
                        {order.paymentMeta?.failureReason || 'Please retry payment to continue fulfillment.'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
                    {TIMELINE_STEPS.map((step, idx) => {
                      const Icon = step.icon;
                      const reached = currentStageIndex >= idx;
                      return (
                        <div key={step.key} className="relative flex flex-col items-start">
                          <div
                            className={`flex h-10 w-10 items-center justify-center rounded-xl border transition ${
                              reached
                                ? 'border-[#4F46E5] bg-[#4F46E5] text-white'
                                : 'border-neutral-200 bg-neutral-50 text-neutral-400 dark:border-neutral-800 dark:bg-neutral-900'
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                          </div>
                          <p
                            className={`mt-2.5 text-xs font-semibold ${
                              reached ? 'text-[#0A0A0A] dark:text-white' : 'text-neutral-400'
                            }`}
                          >
                            {step.label}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {order.statusHistory?.length > 0 && (
                  <ul className="mt-6 space-y-2.5 border-t border-neutral-200 pt-5 dark:border-neutral-800">
                    {order.statusHistory.map((entry, idx) => (
                      <li key={idx} className="flex items-start justify-between gap-4 text-xs">
                        <div>
                          <span className="font-semibold">{entry.status}</span>
                          <span className="mx-2 text-neutral-300 dark:text-neutral-700">·</span>
                          <span className="text-neutral-600 dark:text-neutral-400">
                            {entry.note}
                          </span>
                        </div>
                        <span className="shrink-0 text-neutral-400">
                          {formatDate(entry.timestamp)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Items + Shipping */}
              <div className="grid gap-6 md:grid-cols-12">
                <div className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900/60 md:col-span-7">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-500">
                    Items
                  </h2>
                  <ul className="mt-4 space-y-3">
                    {order.items.map((item) => (
                      <li key={item.productId} className="flex items-center gap-3">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-14 w-14 rounded-xl object-cover bg-neutral-100 dark:bg-neutral-800"
                        />
                        <div className="min-w-0 flex-1">
                          <Link
                            to={`/product/${item.productId}`}
                            className="truncate block text-sm font-semibold hover:text-[#4F46E5]"
                          >
                            {item.name}
                          </Link>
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
                </div>

                <div className="space-y-6 md:col-span-5">
                  <div className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900/60">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-500">
                      Delivery & Summary
                    </h2>
                    <div className="mt-3 text-xs text-neutral-600 dark:text-neutral-400">
                      <p className="font-semibold text-[#0A0A0A] dark:text-white">
                        {order.shippingAddress.fullName}
                      </p>
                      <p>{order.shippingAddress.street}</p>
                      <p>
                        {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
                        {order.shippingAddress.postalCode}
                      </p>
                      <p>{order.shippingAddress.country}</p>
                    </div>

                    <div className="mt-5 space-y-1.5 border-t border-neutral-200 pt-4 text-xs dark:border-neutral-800">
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
                      <div className="flex justify-between pt-2 text-base font-extrabold text-[#0A0A0A] dark:text-white">
                        <span>Total</span>
                        <span>{formatCurrency(order.total)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </PageTransition>
    </div>
  );
}
