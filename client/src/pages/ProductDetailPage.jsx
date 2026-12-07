import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Minus, Plus, ShoppingBag, Star, Shield, Truck, Check } from 'lucide-react';
import { motion } from 'framer-motion';
import Navbar from '../components/Navbar';
import ProductCard from '../components/ProductCard';
import PageTransition from '../components/PageTransition';
import { catalogApi } from '../services/api';
import { useCartStore } from '../store/useCartStore';
import { formatCurrency } from '../utils/format';

export default function ProductDetailPage() {
  const { id } = useParams();
  const addItem = useCartStore((s) => s.addItem);

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      setQuantity(1);
      try {
        const { product: prod } = await catalogApi.getById(id);
        if (!active) return;
        setProduct(prod);

        const relData = await catalogApi.list({
          category: prod.category,
          limit: 5,
        });
        if (!active) return;
        setRelated((relData.items || []).filter((item) => item.id !== prod.id).slice(0, 4));
      } catch (err) {
        if (active) setError(err.message || 'Product not found');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [id]);

  const handleAddToCart = async () => {
    if (!product || product.stock < 1) return;
    setAdding(true);
    try {
      await addItem(product.id, quantity, true);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#0A0A0A]">
      <Navbar />

      <PageTransition>
        <main className="w-full px-4 py-10 sm:px-6 lg:px-10">
          <Link
            to="/"
            className="focus-ring inline-flex items-center gap-2 rounded-lg text-sm font-medium text-neutral-500 transition duration-150 hover:text-[#0A0A0A] dark:text-neutral-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Catalog
          </Link>

          {loading ? (
            <div className="mt-8 grid gap-12 lg:grid-cols-2">
              <div className="aspect-square animate-pulse rounded-2xl bg-neutral-200 dark:bg-neutral-800" />
              <div className="space-y-4 py-4">
                <div className="h-5 w-24 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
                <div className="h-10 w-3/4 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
                <div className="h-8 w-32 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
                <div className="h-24 w-full animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
              </div>
            </div>
          ) : error || !product ? (
            <div className="mt-12 rounded-2xl border border-neutral-200 bg-white p-12 text-center dark:border-neutral-800 dark:bg-neutral-900/50">
              <h2 className="text-xl font-bold">Product unavailable</h2>
              <p className="mt-2 text-sm text-neutral-500">{error}</p>
              <Link
                to="/"
                className="mt-6 inline-block rounded-xl bg-[#0A0A0A] px-5 py-2.5 text-sm font-semibold text-white dark:bg-white dark:text-[#0A0A0A]"
              >
                Return to Catalog
              </Link>
            </div>
          ) : (
            <>
              <div className="mt-8 grid gap-12 lg:grid-cols-2 lg:items-start">
                {/* Product Image */}
                <div className="overflow-hidden rounded-2xl border border-neutral-200/80 bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="aspect-square w-full object-cover"
                  />
                </div>

                {/* Details */}
                <div className="lg:py-2">
                  <div className="flex items-center gap-3">
                    <span className="rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-semibold capitalize tracking-wide dark:border-neutral-800 dark:bg-neutral-900">
                      {product.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                      {Number(product.rating || 4.8).toFixed(1)} ({product.reviewCount || 42} reviews)
                    </span>
                  </div>

                  <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                    {product.name}
                  </h1>

                  <div className="mt-5 flex items-baseline gap-4">
                    <span className="text-3xl font-extrabold tracking-tight">
                      {formatCurrency(product.price)}
                    </span>
                    {product.stock > 5 ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        <Check className="h-3.5 w-3.5" />
                        In Stock ({product.stock} ready to ship)
                      </span>
                    ) : product.stock > 0 ? (
                      <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                        Low Stock — Only {product.stock} left
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                        Out of Stock
                      </span>
                    )}
                  </div>

                  <p className="mt-6 text-base leading-relaxed text-neutral-600 dark:text-neutral-400">
                    {product.description}
                  </p>

                  {/* Quantity + CTA */}
                  <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-neutral-200 pt-8 dark:border-neutral-800">
                    <div className="inline-flex items-center rounded-xl border border-neutral-200 bg-white p-1 dark:border-neutral-800 dark:bg-neutral-900">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        disabled={quantity <= 1}
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="focus-ring rounded-lg p-2.5 text-neutral-600 transition duration-150 hover:bg-neutral-100 disabled:opacity-40 dark:text-neutral-400 dark:hover:bg-neutral-800"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="min-w-[44px] text-center text-sm font-bold">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        disabled={quantity >= product.stock}
                        onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                        className="focus-ring rounded-lg p-2.5 text-neutral-600 transition duration-150 hover:bg-neutral-100 disabled:opacity-40 dark:text-neutral-400 dark:hover:bg-neutral-800"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <motion.button
                      whileTap={{ scale: 0.98 }}
                      type="button"
                      disabled={product.stock < 1 || adding}
                      onClick={handleAddToCart}
                      className="focus-ring flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-7 py-3.5 text-sm font-semibold text-white transition duration-150 hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <ShoppingBag className="h-4 w-4" />
                      {product.stock < 1
                        ? 'Out of Stock'
                        : adding
                        ? 'Adding to Bag...'
                        : `Add to Bag · ${formatCurrency(product.price * quantity)}`}
                    </motion.button>
                  </div>

                  {/* Perks */}
                  <div className="mt-8 grid grid-cols-2 gap-4 rounded-2xl border border-neutral-200/80 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900/50">
                    <div className="flex items-start gap-3">
                      <Truck className="mt-0.5 h-4 w-4 text-[#4F46E5]" />
                      <div className="text-xs">
                        <p className="font-semibold">Complimentary Shipping</p>
                        <p className="mt-0.5 text-neutral-500 dark:text-neutral-400">
                          Free on orders over ₹2,000
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Shield className="mt-0.5 h-4 w-4 text-[#4F46E5]" />
                      <div className="text-xs">
                        <p className="font-semibold">2-Year Warranty</p>
                        <p className="mt-0.5 text-neutral-500 dark:text-neutral-400">
                          Direct replacement guarantee
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Related Products */}
              {related.length > 0 && (
                <section className="mt-20 border-t border-neutral-200 pt-12 dark:border-neutral-800">
                  <div className="mb-8 flex items-center justify-between">
                    <h2 className="text-2xl font-extrabold tracking-tight">
                      Related in {product.category}
                    </h2>
                    <Link
                      to={`/?category=${product.category}`}
                      className="text-sm font-semibold text-[#4F46E5] hover:underline"
                    >
                      View all
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    {related.map((item, idx) => (
                      <ProductCard key={item.id} product={item} index={idx} />
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </main>
      </PageTransition>
    </div>
  );
}
