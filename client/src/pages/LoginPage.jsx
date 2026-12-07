import { useState } from 'react';
import { Link, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, Sun, Moon } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuthStore } from '../store/useAuthStore';
import { useThemeStore } from '../store/useThemeStore';
import { useToastStore } from '../store/useToastStore';

export default function LoginPage() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const login = useAuthStore((s) => s.login);
  const isDark = useThemeStore((s) => s.isDark);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const addToast = useToastStore((s) => s.addToast);

  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login({ email, password });
      addToast({
        type: 'success',
        title: `Welcome back, ${user.name.split(' ')[0]}`,
        message: 'Signed in securely.',
      });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left Brand Panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[#0A0A0A] p-12 text-[#FAFAFA] lg:flex">
        <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-[#4F46E5]/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-indigo-500/10 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-xs font-black text-[#0A0A0A]">
            FK
          </span>
          <span className="text-lg font-extrabold tracking-tighter">Fastkart</span>
        </div>

        <div className="relative z-10 max-w-lg">
          <h1 className="text-5xl font-extrabold leading-[1.08] tracking-tight">
            Designed for clarity. Built to scale.
          </h1>
          <p className="mt-5 text-base leading-relaxed text-neutral-400">
            Curated industrial electronics, architectural apparel, and modern objects —
            powered by stateless microservices, idempotent checkout, and real-time order
            orchestration.
          </p>
        </div>

        <div />
      </div>

      {/* Right Form Panel */}
      <div className="relative flex flex-col justify-center bg-[#FAFAFA] px-6 py-12 dark:bg-[#0A0A0A] sm:px-12 lg:px-20">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="focus-ring absolute right-6 top-6 rounded-xl border border-neutral-200 bg-white p-2.5 text-neutral-600 transition duration-150 hover:text-[#0A0A0A] dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400 dark:hover:text-white"
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="mx-auto w-full max-w-md"
        >
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0A0A0A] text-xs font-black text-white dark:bg-white dark:text-[#0A0A0A]">
              FK
            </span>
            <span className="text-lg font-extrabold tracking-tighter">Fastkart</span>
          </div>

          <h2 className="text-3xl font-extrabold tracking-tight">Sign in</h2>
          <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
            Enter your credentials to access the storefront.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div>
              <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 dark:text-neutral-400">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="focus-ring mt-2 w-full rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm transition duration-150 focus:border-[#4F46E5] dark:border-neutral-800 dark:bg-neutral-900"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 dark:text-neutral-400">
                Password
              </label>
              <div className="relative mt-2">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="focus-ring w-full rounded-xl border border-neutral-200 bg-white px-4 py-3 pr-11 text-sm transition duration-150 focus:border-[#4F46E5] dark:border-neutral-800 dark:bg-neutral-900"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-neutral-400 transition duration-150 hover:text-neutral-700 dark:hover:text-neutral-200"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <motion.button
              whileTap={{ scale: 0.99 }}
              type="submit"
              disabled={loading}
              className="focus-ring flex w-full items-center justify-center gap-2 rounded-xl bg-[#0A0A0A] px-5 py-3.5 text-sm font-semibold text-white transition duration-150 hover:bg-neutral-800 disabled:opacity-60 dark:bg-white dark:text-[#0A0A0A] dark:hover:bg-neutral-200"
            >
              {loading ? 'Signing in...' : 'Sign in'}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </motion.button>
          </form>

          <p className="mt-8 text-center text-sm text-neutral-500 dark:text-neutral-400">
            New to Fastkart?{' '}
            <Link
              to="/register"
              className="font-semibold text-[#4F46E5] transition duration-150 hover:underline"
            >
              Create an account
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
