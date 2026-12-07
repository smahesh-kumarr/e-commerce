import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, SlidersHorizontal, PackageX, RefreshCw } from 'lucide-react';
import Navbar from '../components/Navbar';
import ProductCard from '../components/ProductCard';
import SkeletonCard from '../components/SkeletonCard';
import PageTransition from '../components/PageTransition';
import { catalogApi } from '../services/api';

const CATEGORIES = [
  { id: 'all', label: 'All Objects' },
  { id: 'electronics', label: 'Electronics' },
  { id: 'fashion', label: 'Fashion' },
  { id: 'home', label: 'Home' },
  { id: 'accessories', label: 'Accessories' },
];

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest Arrivals' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Highest Rated' },
  { value: 'name_asc', label: 'Alphabetical' },
];

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);

  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 280);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const nextParams = {};
    if (debouncedSearch) nextParams.search = debouncedSearch;
    if (category !== 'all') nextParams.category = category;
    if (sort !== 'newest') nextParams.sort = sort;
    if (page > 1) nextParams.page = String(page);
    setSearchParams(nextParams, { replace: true });
  }, [debouncedSearch, category, sort, page, setSearchParams]);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await catalogApi.list({
        search: debouncedSearch || undefined,
        category,
        sort,
        page,
        limit: 12,
      });
      setProducts(data.items || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message || 'Failed to load catalog');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, category, sort, page]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleCategoryChange = (catId) => {
    setCategory(catId);
    setPage(1);
  };

  const resetFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setCategory('all');
    setSort('newest');
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#0A0A0A]">
      <Navbar searchValue={search} onSearchChange={setSearch} />

      <PageTransition>
        <main className="w-full px-4 py-10 sm:px-6 lg:px-10">
          {/* Editorial Hero Header */}
          <section className="mb-10 flex flex-col justify-between gap-6 border-b border-neutral-200/80 pb-8 dark:border-neutral-800/80 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4F46E5]">
                Season 04 · Curated Essentials
              </p>
              <h1 className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">
                Objects for modern work & living.
              </h1>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-neutral-500 dark:text-neutral-400">
              Free express shipping on orders over ₹2,000. Every piece is backed by instant
              cloud-native fulfillment.
            </p>
          </section>

          {/* Filter Pills & Sort */}
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Product categories">
              {CATEGORIES.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleCategoryChange(cat.id)}
                    className={`focus-ring rounded-full px-4 py-2 text-xs font-semibold tracking-wide transition duration-150 ${
                      active
                        ? 'bg-[#0A0A0A] text-white dark:bg-white dark:text-[#0A0A0A]'
                        : 'border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300 hover:text-[#0A0A0A] dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400 dark:hover:border-neutral-700 dark:hover:text-white'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 self-start sm:self-auto">
              <span className="text-xs text-neutral-500 dark:text-neutral-400">
                {pagination.total} {pagination.total === 1 ? 'item' : 'items'}
              </span>
              <div className="relative flex items-center">
                <SlidersHorizontal className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-neutral-400" />
                <select
                  aria-label="Sort products"
                  value={sort}
                  onChange={(e) => {
                    setSort(e.target.value);
                    setPage(1);
                  }}
                  className="focus-ring appearance-none rounded-xl border border-neutral-200 bg-white py-2 pl-9 pr-8 text-xs font-semibold text-[#0A0A0A] transition duration-150 hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-900 dark:text-white"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Content Grid */}
          {error ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-neutral-200 bg-white py-20 text-center dark:border-neutral-800 dark:bg-neutral-900/50">
              <p className="text-base font-semibold text-rose-600 dark:text-rose-400">
                {error}
              </p>
              <button
                type="button"
                onClick={fetchProducts}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#0A0A0A] px-4 py-2.5 text-xs font-semibold text-white dark:bg-white dark:text-[#0A0A0A]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </button>
            </div>
          ) : loading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-neutral-200 bg-white py-20 text-center dark:border-neutral-800 dark:bg-neutral-900/50">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-neutral-100 dark:bg-neutral-800">
                <PackageX className="h-6 w-6 text-neutral-400" />
              </div>
              <h2 className="mt-4 text-lg font-bold">No matching products</h2>
              <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                Try adjusting your search query or selected category.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-6 rounded-xl bg-[#4F46E5] px-5 py-2.5 text-xs font-semibold text-white transition duration-150 hover:bg-[#4338CA]"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {products.map((product, index) => (
                <ProductCard key={product.id} product={product} index={index} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {!loading && pagination.totalPages > 1 && (
            <nav
              aria-label="Catalog pagination"
              className="mt-12 flex items-center justify-center gap-2"
            >
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="focus-ring inline-flex items-center gap-1 rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold transition duration-150 hover:bg-neutral-100 disabled:opacity-40 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:bg-neutral-800"
              >
                <ChevronLeft className="h-4 w-4" />
                Prev
              </button>

              {Array.from({ length: pagination.totalPages }).map((_, idx) => {
                const pageNum = idx + 1;
                const active = pageNum === page;
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setPage(pageNum)}
                    className={`focus-ring h-9 w-9 rounded-xl text-xs font-semibold transition duration-150 ${
                      active
                        ? 'bg-[#0A0A0A] text-white dark:bg-white dark:text-[#0A0A0A]'
                        : 'border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}

              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                className="focus-ring inline-flex items-center gap-1 rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold transition duration-150 hover:bg-neutral-100 disabled:opacity-40 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:bg-neutral-800"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </nav>
          )}
        </main>
      </PageTransition>
    </div>
  );
}
