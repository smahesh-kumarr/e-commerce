import { AnimatePresence, motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { X, Minus, Plus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCartStore } from '../store/useCartStore';
import { formatCurrency } from '../utils/format';

export default function CartDrawer() {
  const isDrawerOpen = useCartStore((s) => s.isDrawerOpen);
  const closeDrawer = useCartStore((s) => s.closeDrawer);
  const items = useCartStore((s) => s.items);
  const summary = useCartStore((s) => s.summary);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const navigate = useNavigate();

  const handleNavigate = (path) => {
    closeDrawer();
    navigate(path);
  };

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping bag">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeDrawer}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-neutral-200 bg-white dark:border-neutral-800 dark:bg-[#0A0A0A]"
          >
            <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-5 dark:border-neutral-800">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-[#4F46E5]" />
                <h2 className="text-lg font-semibold tracking-tight">Your Bag</h2>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close bag drawer"
                className="focus-ring rounded-xl p-2 text-neutral-500 transition duration-150 hover:bg-neutral-100 hover:text-neutral-900 dark:hover:bg-neutral-800 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-neutral-100 dark:bg-neutral-900">
                    <ShoppingBag className="h-6 w-6 text-neutral-400" />
                  </div>
                  <p className="mt-4 text-base font-medium">Your bag is empty</p>
                  <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                    Explore the catalog to add minimalist essentials.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleNavigate('/')}
                    className="mt-6 rounded-xl bg-[#0A0A0A] px-5 py-2.5 text-sm font-medium text-white transition duration-150 hover:bg-neutral-800 dark:bg-white dark:text-[#0A0A0A]"
                  >
                    Browse Catalog
                  </button>
                </div>
              ) : (
                <ul className="space-y-4">
                  {items.map((item) => (
                    <li
                      key={item.productId}
                      className="flex gap-4 rounded-2xl border border-neutral-200/80 p-3 dark:border-neutral-800"
                    >
                      <Link
                        to={`/product/${item.productId}`}
                        onClick={closeDrawer}
                        className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-neutral-100 dark:bg-neutral-800"
                      >
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      </Link>

                      <div className="flex flex-1 flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={`/product/${item.productId}`}
                            onClick={closeDrawer}
                            className="line-clamp-1 text-sm font-semibold hover:text-[#4F46E5]"
                          >
                            {item.name}
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeItem(item.productId)}
                            aria-label={`Remove ${item.name}`}
                            className="text-neutral-400 transition duration-150 hover:text-rose-500"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="mt-2 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-xl border border-neutral-200 dark:border-neutral-800">
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              onClick={() =>
                                updateQuantity(item.productId, item.quantity - 1)
                              }
                              className="px-2 py-1 text-neutral-600 transition duration-150 hover:text-black dark:text-neutral-400 dark:hover:text-white"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-[28px] text-center text-xs font-semibold">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label="Increase quantity"
                              disabled={item.quantity >= item.stock}
                              onClick={() =>
                                updateQuantity(item.productId, item.quantity + 1)
                              }
                              className="px-2 py-1 text-neutral-600 transition duration-150 hover:text-black disabled:opacity-40 dark:text-neutral-400 dark:hover:text-white"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <span className="text-sm font-semibold">
                            {formatCurrency(item.lineTotal)}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {items.length > 0 && (
              <div className="border-t border-neutral-200 px-6 py-5 dark:border-neutral-800">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-neutral-500 dark:text-neutral-400">
                    <span>Subtotal</span>
                    <span>{formatCurrency(summary.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-neutral-500 dark:text-neutral-400">
                    <span>Shipping</span>
                    <span>
                      {summary.shipping === 0 ? 'Free' : formatCurrency(summary.shipping)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 text-base font-bold">
                    <span>Estimated Total</span>
                    <span>{formatCurrency(summary.total)}</span>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleNavigate('/cart')}
                    className="focus-ring rounded-xl border border-neutral-300 px-4 py-3 text-sm font-semibold transition duration-150 hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
                  >
                    View Bag
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate('/checkout')}
                    className="focus-ring inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 py-3 text-sm font-semibold text-white transition duration-150 hover:bg-[#4338CA]"
                  >
                    Checkout
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
