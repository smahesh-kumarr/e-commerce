import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Search,
  ShoppingBag,
  Sun,
  Moon,
  User,
  LogOut,
  Package,
  ShieldCheck,
  ChevronDown,
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useCartStore } from '../store/useCartStore';
import { useThemeStore } from '../store/useThemeStore';

export default function Navbar({ searchValue, onSearchChange }) {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const itemCount = useCartStore((s) => s.itemCount);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const isDark = useThemeStore((s) => s.isDark);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);

  const [localSearch, setLocalSearch] = useState(searchValue || '');
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setLocalSearch(searchValue || '');
  }, [searchValue]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (onSearchChange) {
      onSearchChange(localSearch);
    } else {
      navigate(`/?search=${encodeURIComponent(localSearch.trim())}`);
    }
  };

  const handleInputChange = (e) => {
    const value = e.target.value;
    setLocalSearch(value);
    if (onSearchChange) {
      onSearchChange(value);
    }
  };

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-[#FAFAFA]/85 backdrop-blur-md dark:border-neutral-800/80 dark:bg-[#0A0A0A]/85">
      <div className="flex h-16 w-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
        {/* Brand */}
        <Link
          to="/"
          className="focus-ring flex items-center gap-2.5 rounded-lg text-lg font-extrabold tracking-tighter"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0A0A0A] text-xs font-black text-white dark:bg-white dark:text-[#0A0A0A]">
            FK
          </span>
          <span className="hidden sm:inline">Fastkart</span>
        </Link>

        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="flex-1 max-w-xl">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              value={localSearch}
              onChange={handleInputChange}
              placeholder="Search products, audio, apparel..."
              aria-label="Search products"
              className="focus-ring w-full rounded-xl border border-neutral-200 bg-white py-2 pl-10 pr-4 text-sm text-[#0A0A0A] placeholder:text-neutral-400 transition duration-150 focus:border-[#4F46E5] dark:border-neutral-800 dark:bg-neutral-900 dark:text-[#FAFAFA]"
            />
          </div>
        </form>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <Link
            to="/orders"
            className={`focus-ring hidden rounded-xl px-3 py-2 text-sm font-medium transition duration-150 md:inline-flex ${
              location.pathname.startsWith('/orders')
                ? 'bg-neutral-200/70 text-[#0A0A0A] dark:bg-neutral-800 dark:text-white'
                : 'text-neutral-600 hover:bg-neutral-100 hover:text-[#0A0A0A] dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-white'
            }`}
          >
            Orders
          </Link>

          {user?.role === 'admin' && (
            <Link
              to="/admin"
              className={`focus-ring hidden items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition duration-150 md:inline-flex ${
                location.pathname.startsWith('/admin')
                  ? 'bg-[#4F46E5]/10 text-[#4F46E5]'
                  : 'text-neutral-600 hover:bg-neutral-100 hover:text-[#0A0A0A] dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-white'
              }`}
            >
              <ShieldCheck className="h-4 w-4 text-[#4F46E5]" />
              Admin
            </Link>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="focus-ring rounded-xl p-2.5 text-neutral-600 transition duration-150 hover:bg-neutral-100 hover:text-[#0A0A0A] dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-white"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={openDrawer}
            aria-label={`Open shopping bag (${itemCount} items)`}
            className="focus-ring relative rounded-xl p-2.5 text-neutral-700 transition duration-150 hover:bg-neutral-100 hover:text-[#0A0A0A] dark:text-neutral-300 dark:hover:bg-neutral-900 dark:hover:text-white"
          >
            <ShoppingBag className="h-5 w-5" />
            {itemCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#4F46E5] px-1 text-[11px] font-bold text-white">
                {itemCount}
              </span>
            )}
          </button>

          {/* User dropdown */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-label="User menu"
              className="focus-ring flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-2.5 py-1.5 text-sm font-medium transition duration-150 hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-neutral-100 text-xs font-bold text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200">
                {user?.name?.charAt(0)?.toUpperCase() || <User className="h-3.5 w-3.5" />}
              </span>
              <span className="hidden max-w-[110px] truncate sm:inline">
                {user?.name?.split(' ')[0] || 'Account'}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-neutral-400" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-60 origin-top-right rounded-2xl border border-neutral-200 bg-white p-2 shadow-soft dark:border-neutral-800 dark:bg-neutral-900 dark:shadow-soft-dark">
                <div className="border-b border-neutral-100 px-3 py-2.5 dark:border-neutral-800">
                  <p className="truncate text-sm font-semibold">{user?.name}</p>
                  <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
                    {user?.email}
                  </p>
                  {user?.role === 'admin' && (
                    <span className="mt-1.5 inline-block rounded-full bg-[#4F46E5]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#4F46E5]">
                      Administrator
                    </span>
                  )}
                </div>

                <div className="mt-1.5 space-y-0.5">
                  <Link
                    to="/orders"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-neutral-700 transition duration-150 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
                  >
                    <Package className="h-4 w-4" />
                    Order History
                  </Link>
                  <Link
                    to="/cart"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-neutral-700 transition duration-150 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    Shopping Bag
                  </Link>
                  {user?.role === 'admin' && (
                    <Link
                      to="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-[#4F46E5] transition duration-150 hover:bg-indigo-50 dark:hover:bg-indigo-950/30"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      Admin Console
                    </Link>
                  )}
                </div>

                <div className="mt-1.5 border-t border-neutral-100 pt-1.5 dark:border-neutral-800">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-rose-600 transition duration-150 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
