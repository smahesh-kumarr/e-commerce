import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';
import Navbar from '../components/Navbar';
import PageTransition from '../components/PageTransition';
import { useCartStore } from '../store/useCartStore';
import { formatCurrency } from '../utils/format';

export default function CartPage() {
  const items = useCartStore((s) => s.items);
  const summary = useCartStore((s) => s.summary);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const clearCart = useCartStore((s) => s.clearCart);
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#0A0A0A]">
      <Navbar />

      <PageTransition>
        <main className="w-full px-4 py-10 sm:px-6 lg:px-10">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-6 dark:border-neutral-800">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">Shopping Bag</h1>
              <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                Review your items before proceeding to checkout.
              </p>
            </div>
            {items.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="focus-ring rounded-xl border border-neutral-200 px-3.5 py-2 text-xs font-semibold text-neutral-600 transition duration-150 hover:border-rose-300 hover:text-rose-600 dark:border-neutral-800 dark:text-neutral-400"
              >
                Clear Bag
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <div className="mt-12 flex flex-col items-center justify-center rounded-2xl border border-neutral-200 bg-white py-24 text-center dark:border-neutral-800 dark:bg-neutral-900/50">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-neutral-100 dark:bg-neutral-800">
                <ShoppingBag className="h-7 w-7 text-neutral-400" />
              </div>
              <h2 className="mt-5 text-xl font-bold">Your bag is empty</h2>
              <p className="mt-2 max-w-sm text-sm text-neutral-500 dark:text-neutral-400">
                Looks like you haven&apos;t added anything yet. Explore our latest collection.
              </p>
              <Link
                to="/"
                className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#0A0A0A] px-6 py-3 text-sm font-semibold text-white transition duration-150 hover:bg-neutral-800 dark:bg-white dark:text-[#0A0A0A]"
              >
                <ArrowLeft className="h-4 w-4" />
                Continue Shopping
              </Link>
            </div>
          ) : (
            <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:items-start">
              {/* Line Items */}
              <div className="space-y-4 lg:col-span-8">
                {items.map((item) => (
                  <div
                    key={item.productId}
                    className="flex flex-col gap-4 rounded-2xl border border-neutral-200/90 bg-white p-4 sm:flex-row sm:items-center dark:border-neutral-800 dark:bg-neutral-900/60"
                  >
                    <Link
                      to={`/product/${item.productId}`}
                      className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-neutral-100 dark:bg-neutral-800"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="flex flex-1 flex-col justify-between gap-2">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                            {item.category}
                          </span>
                          <Link
                            to={`/product/${item.productId}`}
                            className="block text-base font-semibold hover:text-[#4F46E5]"
                          >
                            {item.name}
                          </Link>
                          <p className="mt-0.5 text-sm text-neutral-500 dark:text-neutral-400">
                            {formatCurrency(item.price)} each
                          </p>
                        </div>

                        <p className="text-base font-bold">
                          {formatCurrency(item.lineTotal)}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <div className="inline-flex items-center rounded-xl border border-neutral-200 dark:border-neutral-800">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                            className="px-3 py-1.5 text-neutral-600 transition duration-150 hover:text-black dark:text-neutral-400 dark:hover:text-white"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-[32px] text-center text-xs font-bold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            disabled={item.quantity >= item.stock}
                            onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                            className="px-3 py-1.5 text-neutral-600 transition duration-150 hover:text-black disabled:opacity-40 dark:text-neutral-400 dark:hover:text-white"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeItem(item.productId)}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-neutral-500 transition duration-150 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Order Summary */}
              <aside className="rounded-2xl border border-neutral-200/90 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900/60 lg:col-span-4">
                <h2 className="text-lg font-bold tracking-tight">Order Summary</h2>

                <div className="mt-6 space-y-3 text-sm">
                  <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
                    <span>Subtotal</span>
                    <span className="font-medium text-[#0A0A0A] dark:text-white">
                      {formatCurrency(summary.subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
                    <span>Estimated Tax (8%)</span>
                    <span className="font-medium text-[#0A0A0A] dark:text-white">
                      {formatCurrency(summary.tax)}
                    </span>
                  </div>
                  <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
                    <span>Shipping</span>
                    <span className="font-medium text-[#0A0A0A] dark:text-white">
                      {summary.shipping === 0 ? 'Free' : formatCurrency(summary.shipping)}
                    </span>
                  </div>
                  {summary.shipping > 0 && (
                    <p className="rounded-xl bg-indigo-50 px-3 py-2 text-xs text-[#4F46E5] dark:bg-indigo-950/30 dark:text-indigo-300">
                      Add {formatCurrency(2000 - summary.subtotal)} more for complimentary shipping.
                    </p>
                  )}
                  <div className="flex justify-between border-t border-neutral-200 pt-4 text-base font-extrabold dark:border-neutral-800">
                    <span>Total</span>
                    <span>{formatCurrency(summary.total)}</span>
                  </div>
                </div>

                <motion.button
                  whileTap={{ scale: 0.99 }}
                  type="button"
                  onClick={() => navigate('/checkout')}
                  className="focus-ring mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-5 py-3.5 text-sm font-semibold text-white transition duration-150 hover:bg-[#4338CA]"
                >
                  Proceed to Checkout
                  <ArrowRight className="h-4 w-4" />
                </motion.button>

                <Link
                  to="/"
                  className="mt-4 block text-center text-xs font-medium text-neutral-500 transition duration-150 hover:text-[#0A0A0A] dark:text-neutral-400 dark:hover:text-white"
                >
                  Continue Shopping
                </Link>
              </aside>
            </div>
          )}
        </main>
      </PageTransition>
    </div>
  );
}
