import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, Star, Check } from 'lucide-react';
import { useCartStore } from '../store/useCartStore';
import { formatCurrency } from '../utils/format';

export default function ProductCard({ product, index = 0 }) {
  const addItem = useCartStore((s) => s.addItem);
  const [adding, setAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (product.stock < 1 || adding) return;
    setAdding(true);
    try {
      await addItem(product.id, 1, true);
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 1200);
    } catch {
      // toast handled in store
    } finally {
      setAdding(false);
    }
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: Math.min(index * 0.04, 0.35), ease: 'easeOut' }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-neutral-200/90 bg-white transition-all duration-150 hover:border-neutral-300 hover:shadow-soft dark:border-neutral-800 dark:bg-neutral-900/70 dark:hover:border-neutral-700 dark:hover:shadow-soft-dark"
    >
      <Link
        to={`/product/${product.id}`}
        className="focus-ring relative block aspect-[4/3] overflow-hidden bg-neutral-100 dark:bg-neutral-800"
      >
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
        />
        {product.stock === 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-neutral-900/85 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-white backdrop-blur-sm">
            Sold out
          </span>
        )}
        {product.featured && product.stock > 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-[#4F46E5]/90 px-2.5 py-1 text-[11px] font-medium tracking-wide text-white backdrop-blur-sm">
            Featured
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span className="capitalize tracking-wide">{product.category}</span>
            <span className="inline-flex items-center gap-1 font-medium text-neutral-700 dark:text-neutral-300">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {Number(product.rating || 4.8).toFixed(1)}
            </span>
          </div>

          <Link
            to={`/product/${product.id}`}
            className="focus-ring mt-1.5 block rounded-sm"
          >
            <h3 className="line-clamp-1 text-base font-semibold tracking-tight text-[#0A0A0A] transition-colors duration-150 group-hover:text-[#4F46E5] dark:text-[#FAFAFA]">
              {product.name}
            </h3>
          </Link>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <span className="text-lg font-bold tracking-tight text-[#0A0A0A] dark:text-[#FAFAFA]">
            {formatCurrency(product.price)}
          </span>

          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            disabled={product.stock < 1 || adding}
            onClick={handleQuickAdd}
            aria-label={`Add ${product.name} to cart`}
            className={`focus-ring inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all duration-150 ${
              product.stock < 1
                ? 'cursor-not-allowed bg-neutral-100 text-neutral-400 dark:bg-neutral-800 dark:text-neutral-600'
                : justAdded
                ? 'bg-emerald-600 text-white'
                : 'bg-[#0A0A0A] text-white hover:bg-neutral-800 dark:bg-[#FAFAFA] dark:text-[#0A0A0A] dark:hover:bg-neutral-200'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Added
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                {adding ? 'Adding...' : 'Add'}
              </>
            )}
          </motion.button>
        </div>
      </div>
    </motion.article>
  );
}
