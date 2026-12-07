import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldCheck, AlertCircle } from 'lucide-react';
import { orderApi, paymentApi } from '../services/api';
import { useCartStore } from '../store/useCartStore';

export default function PaymentProcessingPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const fetchCart = useCartStore((s) => s.fetchCart);
  const startedRef = useRef(false);

  const [stage, setStage] = useState('Initializing secure checkout...');
  const [fatalError, setFatalError] = useState('');

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const payload = location.state;
    if (!payload || !payload.paymentDetails) {
      navigate('/cart', { replace: true });
      return;
    }

    const executeFlow = async () => {
      try {
        let orderId = payload.existingOrderId;

        if (!orderId) {
          setStage('Creating order snapshot & reserving inventory...');
          const { order } = await orderApi.create(
            { shippingAddress: payload.shippingAddress },
            payload.orderIdempotencyKey
          );
          orderId = order.id;
          await fetchCart();
        }

        const isQr = payload.paymentDetails.method === 'QR';
        setStage(
          isQr
            ? 'Verifying UPI QR payment with gateway...'
            : 'Authorizing card with simulated payment gateway...'
        );

        const simulatePayload = isQr
          ? {
              method: 'QR',
              orderId,
              qrReference: payload.paymentDetails.qrReference,
              outcome: payload.paymentDetails.outcome || 'AUTO',
            }
          : {
              method: 'CARD',
              orderId,
              cardholderName: payload.paymentDetails.cardholderName,
              cardNumber: payload.paymentDetails.cardNumber,
              expiry: payload.paymentDetails.expiry,
              cvc: payload.paymentDetails.cvc,
            };

        const paymentResult = await paymentApi.simulate(
          simulatePayload,
          payload.paymentIdempotencyKey
        );

        navigate(`/order-success/${orderId}`, {
          replace: true,
          state: { paymentResult },
        });
      } catch (err) {
        setFatalError(err.message || 'Unable to process payment request');
      }
    };

    executeFlow();
  }, [location.state, navigate, fetchCart]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAFAFA] px-4 dark:bg-[#0A0A0A]">
      <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-10 text-center shadow-soft dark:border-neutral-800 dark:bg-neutral-900 dark:shadow-soft-dark">
        {fatalError ? (
          <>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
              <AlertCircle className="h-8 w-8" />
            </div>
            <h1 className="mt-6 text-2xl font-extrabold tracking-tight">
              Checkout Interrupted
            </h1>
            <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
              {fatalError}
            </p>
            <div className="mt-8 flex justify-center gap-3">
              <Link
                to="/checkout"
                className="rounded-xl bg-[#0A0A0A] px-5 py-3 text-sm font-semibold text-white dark:bg-white dark:text-[#0A0A0A]"
              >
                Return to Checkout
              </Link>
              <Link
                to="/orders"
                className="rounded-xl border border-neutral-200 px-5 py-3 text-sm font-semibold dark:border-neutral-800"
              >
                My Orders
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="relative mx-auto flex h-20 w-20 items-center justify-center">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-0 rounded-full border-2 border-neutral-200 border-t-[#4F46E5] dark:border-neutral-800 dark:border-t-[#4F46E5]"
              />
              <motion.div
                animate={{ scale: [1, 1.08, 1] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-[#4F46E5] dark:bg-indigo-950/50"
              >
                <ShieldCheck className="h-6 w-6" />
              </motion.div>
            </div>

            <h1 className="mt-7 text-2xl font-extrabold tracking-tight">
              Processing Payment
            </h1>
            <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
              {stage}
            </p>
            <p className="mt-6 text-xs text-neutral-400">
              Do not refresh this window · Protected by idempotency keys
            </p>
          </>
        )}
      </div>
    </div>
  );
}
