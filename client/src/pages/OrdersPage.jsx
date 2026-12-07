import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ChevronRight, ShoppingBag } from 'lucide-react';
import Navbar from '../components/Navbar';
import PageTransition from '../components/PageTransition';
import StatusBadge from '../components/StatusBadge';
import { orderApi } from '../services/api';
import { formatCurrency, formatDate } from '../utils/format';

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = await orderApi.listMine();
        if (active) setOrders(data.orders || []);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load orders');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#0A0A0A]">
      <Navbar />

      <PageTransition>
        <main className="w-full px-4 py-10 sm:px-6 lg:px-10">
          <div className="border-b border-neutral-200 pb-6 dark:border-neutral-800">
            <h1 className="text-3xl font-extrabold tracking-tight">Order History</h1>
            <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
              Track shipments, view receipts, and retry pending payments.
            </p>
          </div>

          {loading ? (
            <div className="mt-8 space-y-4">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-28 animate-pulse rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900"
                />
              ))}
            </div>
          ) : error ? (
            <div className="mt-8 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-600 dark:border-rose-900/50 dark:bg-rose-950/30">
              {error}
            </div>
          ) : orders.length === 0 ? (
            <div className="mt-12 flex flex-col items-center justify-center rounded-2xl border border-neutral-200 bg-white py-20 text-center dark:border-neutral-800 dark:bg-neutral-900/50">
              <Package className="h-10 w-10 text-neutral-400" />
              <h2 className="mt-4 text-lg font-bold">No orders yet</h2>
              <p className="mt-1 text-sm text-neutral-500">
                When you place an order, it will appear here.
              </p>
              <Link
                to="/"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0A0A0A] px-5 py-2.5 text-sm font-semibold text-white dark:bg-white dark:text-[#0A0A0A]"
              >
                <ShoppingBag className="h-4 w-4" />
                Start Shopping
              </Link>
            </div>
          ) : (
            <div className="mt-8 space-y-4">
              {orders.map((order) => (
                <Link
                  key={order.id}
                  to={`/orders/${order.id}`}
                  className="focus-ring flex flex-col justify-between gap-4 rounded-2xl border border-neutral-200/90 bg-white p-5 transition duration-150 hover:border-neutral-300 hover:shadow-soft dark:border-neutral-800 dark:bg-neutral-900/60 dark:hover:border-neutral-700 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-sm font-bold">
                        {order.orderNumber}
                      </span>
                      <StatusBadge status={order.status} />
                    </div>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      Placed {formatDate(order.createdAt)} · {order.items.length}{' '}
                      {order.items.length === 1 ? 'item' : 'items'}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="text-left sm:text-right">
                      <p className="text-base font-extrabold">
                        {formatCurrency(order.total)}
                      </p>
                      {order.transactionId && (
                        <p className="font-mono text-[11px] text-neutral-400">
                          {order.transactionId}
                        </p>
                      )}
                    </div>
                    <ChevronRight className="h-5 w-5 text-neutral-400" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </main>
      </PageTransition>
    </div>
  );
}
