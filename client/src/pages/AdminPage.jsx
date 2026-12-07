import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X, Package, ShoppingBag } from 'lucide-react';
import Navbar from '../components/Navbar';
import PageTransition from '../components/PageTransition';
import StatusBadge from '../components/StatusBadge';
import { catalogApi, orderApi } from '../services/api';
import { useToastStore } from '../store/useToastStore';
import { formatCurrency, formatDate } from '../utils/format';

const EMPTY_FORM = {
  name: '',
  description: '',
  price: '',
  category: 'electronics',
  image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
  stock: '15',
};

export default function AdminPage() {
  const addToast = useToastStore((s) => s.addToast);
  const [tab, setTab] = useState('products');

  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [prodData, orderData] = await Promise.all([
        catalogApi.list({ limit: 48, sort: 'newest' }),
        orderApi.listAllAdmin(),
      ]);
      setProducts(prodData.items || []);
      setOrders(orderData.orders || []);
    } catch (err) {
      addToast({ type: 'error', title: 'Load failed', message: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingId(product.id);
    setForm({
      name: product.name,
      description: product.description,
      price: String(product.price),
      category: product.category,
      image: product.image,
      stock: String(product.stock),
    });
    setModalOpen(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        category: form.category,
        image: form.image.trim(),
        stock: Number(form.stock),
      };

      if (editingId) {
        await catalogApi.update(editingId, payload);
        addToast({ type: 'success', title: 'Product updated' });
      } else {
        await catalogApi.create(payload);
        addToast({ type: 'success', title: 'Product created' });
      }

      setModalOpen(false);
      await fetchAll();
    } catch (err) {
      addToast({ type: 'error', title: 'Save failed', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (product) => {
    if (!window.confirm(`Delete "${product.name}"?`)) return;
    try {
      await catalogApi.remove(product.id);
      addToast({ type: 'success', title: 'Product deleted' });
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
    } catch (err) {
      addToast({ type: 'error', title: 'Delete failed', message: err.message });
    }
  };

  const handleAdvanceStatus = async (order, nextStatus) => {
    try {
      const { order: updated } = await orderApi.updateStatus(order.id, {
        status: nextStatus,
      });
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      addToast({
        type: 'success',
        title: `Order ${updated.orderNumber}`,
        message: `Marked as ${nextStatus}`,
      });
    } catch (err) {
      addToast({ type: 'error', title: 'Update failed', message: err.message });
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#0A0A0A]">
      <Navbar />

      <PageTransition>
        <main className="w-full px-4 py-10 sm:px-6 lg:px-10">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-6 dark:border-neutral-800">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4F46E5]">
                Admin Console
              </p>
              <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
                Catalog & Order Operations
              </h1>
            </div>

            {tab === 'products' && (
              <button
                type="button"
                onClick={openCreateModal}
                className="focus-ring inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] px-4 py-2.5 text-sm font-semibold text-white transition duration-150 hover:bg-[#4338CA]"
              >
                <Plus className="h-4 w-4" />
                Add Product
              </button>
            )}
          </div>

          {/* Tabs */}
          <div className="mt-6 flex gap-2">
            <button
              type="button"
              onClick={() => setTab('products')}
              className={`focus-ring inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition duration-150 ${
                tab === 'products'
                  ? 'bg-[#0A0A0A] text-white dark:bg-white dark:text-[#0A0A0A]'
                  : 'border border-neutral-200 bg-white text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400'
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Products ({products.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`focus-ring inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition duration-150 ${
                tab === 'orders'
                  ? 'bg-[#0A0A0A] text-white dark:bg-white dark:text-[#0A0A0A]'
                  : 'border border-neutral-200 bg-white text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400'
              }`}
            >
              <Package className="h-3.5 w-3.5" />
              Orders ({orders.length})
            </button>
          </div>

          {/* Tables */}
          {loading ? (
            <div className="mt-6 h-64 animate-pulse rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900" />
          ) : tab === 'products' ? (
            <div className="mt-6 overflow-x-auto rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900/60">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-neutral-200 text-xs uppercase tracking-wider text-neutral-500 dark:border-neutral-800">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Product</th>
                    <th className="px-5 py-4 font-semibold">Category</th>
                    <th className="px-5 py-4 font-semibold">Price</th>
                    <th className="px-5 py-4 font-semibold">Stock</th>
                    <th className="px-5 py-4 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {products.map((product) => (
                    <tr key={product.id} className="hover:bg-neutral-50/70 dark:hover:bg-neutral-800/30">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={product.image}
                            alt={product.name}
                            className="h-10 w-10 rounded-lg object-cover bg-neutral-100 dark:bg-neutral-800"
                          />
                          <span className="font-semibold">{product.name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 capitalize text-neutral-500">
                        {product.category}
                      </td>
                      <td className="px-5 py-3.5 font-semibold">
                        {formatCurrency(product.price)}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`font-medium ${
                            product.stock === 0
                              ? 'text-rose-500'
                              : product.stock < 10
                              ? 'text-amber-500'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {product.stock}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(product)}
                            aria-label={`Edit ${product.name}`}
                            className="rounded-lg p-2 text-neutral-500 transition hover:bg-neutral-100 hover:text-[#0A0A0A] dark:hover:bg-neutral-800 dark:hover:text-white"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(product)}
                            aria-label={`Delete ${product.name}`}
                            className="rounded-lg p-2 text-neutral-500 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="mt-6 overflow-x-auto rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900/60">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-neutral-200 text-xs uppercase tracking-wider text-neutral-500 dark:border-neutral-800">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Order</th>
                    <th className="px-5 py-4 font-semibold">Customer</th>
                    <th className="px-5 py-4 font-semibold">Date</th>
                    <th className="px-5 py-4 font-semibold">Total</th>
                    <th className="px-5 py-4 font-semibold">Status</th>
                    <th className="px-5 py-4 text-right font-semibold">Fulfillment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {orders.map((order) => (
                    <tr key={order.id} className="hover:bg-neutral-50/70 dark:hover:bg-neutral-800/30">
                      <td className="px-5 py-3.5 font-mono text-xs font-bold">
                        {order.orderNumber}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium">{order.userName || order.shippingAddress?.fullName}</p>
                        <p className="text-xs text-neutral-400">{order.userEmail}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-neutral-500">
                        {formatDate(order.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 font-bold">
                        {formatCurrency(order.total)}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {order.status === 'PAID' && (
                          <button
                            type="button"
                            onClick={() => handleAdvanceStatus(order, 'SHIPPED')}
                            className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-700"
                          >
                            Mark Shipped
                          </button>
                        )}
                        {order.status === 'SHIPPED' && (
                          <button
                            type="button"
                            onClick={() => handleAdvanceStatus(order, 'DELIVERED')}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                          >
                            Mark Delivered
                          </button>
                        )}
                        {(order.status === 'DELIVERED' ||
                          order.status === 'PENDING' ||
                          order.status === 'FAILED') && (
                          <span className="text-xs text-neutral-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </PageTransition>

      {/* Product Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-lg rounded-2xl border border-neutral-200 bg-white p-6 shadow-soft dark:border-neutral-800 dark:bg-neutral-900">
            <div className="flex items-center justify-between border-b border-neutral-200 pb-4 dark:border-neutral-800">
              <h2 className="text-lg font-bold">
                {editingId ? 'Edit Product' : 'Add Product'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Name
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="focus-ring mt-1.5 w-full rounded-xl border border-neutral-200 bg-transparent px-3.5 py-2.5 text-sm dark:border-neutral-800"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    Price (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="focus-ring mt-1.5 w-full rounded-xl border border-neutral-200 bg-transparent px-3.5 py-2.5 text-sm dark:border-neutral-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    Stock
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="focus-ring mt-1.5 w-full rounded-xl border border-neutral-200 bg-transparent px-3.5 py-2.5 text-sm dark:border-neutral-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="focus-ring mt-1.5 w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm dark:border-neutral-800 dark:bg-neutral-900"
                  >
                    <option value="electronics">Electronics</option>
                    <option value="fashion">Fashion</option>
                    <option value="home">Home</option>
                    <option value="accessories">Accessories</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Image URL
                </label>
                <input
                  type="url"
                  required
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  className="focus-ring mt-1.5 w-full rounded-xl border border-neutral-200 bg-transparent px-3.5 py-2.5 text-sm dark:border-neutral-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Description
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="focus-ring mt-1.5 w-full rounded-xl border border-neutral-200 bg-transparent px-3.5 py-2.5 text-sm dark:border-neutral-800"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-neutral-200 px-4 py-2.5 text-sm font-semibold dark:border-neutral-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#4F46E5] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4338CA] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
