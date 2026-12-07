import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Check,
  CreditCard,
  MapPin,
  ClipboardCheck,
  ArrowRight,
  ArrowLeft,
  Lock,
  QrCode,
} from 'lucide-react';
import { motion } from 'framer-motion';
import Navbar from '../components/Navbar';
import PageTransition from '../components/PageTransition';
import QrPaymentPanel from '../components/QrPaymentPanel';
import { useCartStore } from '../store/useCartStore';
import { useAuthStore } from '../store/useAuthStore';
import { formatCurrency, formatCardNumberInput, formatExpiryInput, generateUuid } from '../utils/format';

const STEPS = [
  { id: 1, label: 'Address', icon: MapPin },
  { id: 2, label: 'Payment', icon: CreditCard },
  { id: 3, label: 'Review', icon: ClipboardCheck },
];

export default function CheckoutPage() {
  const user = useAuthStore((s) => s.user);
  const items = useCartStore((s) => s.items);
  const summary = useCartStore((s) => s.summary);
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [address, setAddress] = useState({
    fullName: user?.name || '',
    street: '12th Main, Indiranagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560038',
    country: 'India',
  });

  const [paymentMethod, setPaymentMethod] = useState('QR'); // 'QR' | 'CARD'
  const [qrOutcome, setQrOutcome] = useState('SUCCESS');

  const [card, setCard] = useState({
    cardholderName: user?.name || '',
    cardNumber: '4242 4242 4242 4242',
    expiry: '12/28',
    cvc: '424',
  });

  const [formError, setFormError] = useState('');

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#0A0A0A]">
        <Navbar />
        <main className="mx-auto max-w-2xl px-4 py-20 text-center">
          <h1 className="text-2xl font-bold">Your bag is empty</h1>
          <p className="mt-2 text-sm text-neutral-500">
            Add products to your bag before checking out.
          </p>
          <Link
            to="/"
            className="mt-6 inline-block rounded-xl bg-[#0A0A0A] px-6 py-3 text-sm font-semibold text-white dark:bg-white dark:text-[#0A0A0A]"
          >
            Browse Catalog
          </Link>
        </main>
      </div>
    );
  }

  const validateAddress = () => {
    const required = ['fullName', 'street', 'city', 'state', 'postalCode', 'country'];
    for (const field of required) {
      if (!address[field]?.trim()) {
        setFormError('Please fill in all shipping address fields.');
        return false;
      }
    }
    setFormError('');
    return true;
  };

  const validatePayment = () => {
    if (paymentMethod === 'QR') {
      setFormError('');
      return true;
    }

    const digits = card.cardNumber.replace(/\s+/g, '');
    if (card.cardholderName.trim().length < 2) {
      setFormError('Enter the cardholder name.');
      return false;
    }
    if (!/^\d{13,19}$/.test(digits)) {
      setFormError('Card number must be 13 to 19 digits.');
      return false;
    }
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(card.expiry.trim())) {
      setFormError('Expiry must be in MM/YY format.');
      return false;
    }
    if (!/^\d{3,4}$/.test(card.cvc.trim())) {
      setFormError('CVC must be 3 or 4 digits.');
      return false;
    }
    setFormError('');
    return true;
  };

  const handleNext = () => {
    if (step === 1 && validateAddress()) setStep(2);
    else if (step === 2 && validatePayment()) setStep(3);
  };

  const handlePlaceOrder = () => {
    const orderIdempotencyKey = `ord-${generateUuid()}`;
    const paymentIdempotencyKey = `pay-${generateUuid()}`;

    const paymentDetails =
      paymentMethod === 'QR'
        ? {
            method: 'QR',
            qrReference: `fastkart@upi|${summary.total}`,
            outcome: qrOutcome,
          }
        : {
            method: 'CARD',
            ...card,
          };

    navigate('/payment-processing', {
      state: {
        shippingAddress: address,
        paymentDetails,
        orderIdempotencyKey,
        paymentIdempotencyKey,
      },
    });
  };

  const maskedCard = `•••• •••• •••• ${card.cardNumber.replace(/\s+/g, '').slice(-4) || '0000'}`;

  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-[#0A0A0A]">
      <Navbar />

      <PageTransition>
        <main className="w-full px-4 py-10 sm:px-6 lg:px-10">
          {/* 3-Step Progress Indicator */}
          <div className="mb-10">
            <h1 className="text-3xl font-extrabold tracking-tight">Checkout</h1>
            <nav aria-label="Checkout steps" className="mt-6 flex items-center gap-3 sm:gap-6">
              {STEPS.map((s, idx) => {
                const Icon = s.icon;
                const isDone = step > s.id;
                const isCurrent = step === s.id;
                return (
                  <div key={s.id} className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={s.id > step}
                      onClick={() => s.id < step && setStep(s.id)}
                      className={`focus-ring flex items-center gap-2.5 rounded-full px-4 py-2 text-xs font-semibold transition duration-150 ${
                        isCurrent
                          ? 'bg-[#4F46E5] text-white'
                          : isDone
                          ? 'bg-[#0A0A0A] text-white dark:bg-white dark:text-[#0A0A0A]'
                          : 'border border-neutral-200 bg-white text-neutral-400 dark:border-neutral-800 dark:bg-neutral-900'
                      }`}
                    >
                      {isDone ? <Check className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5" />}
                      <span>{s.label}</span>
                    </button>
                    {idx < STEPS.length - 1 && (
                      <div className="hidden h-px w-10 bg-neutral-300 dark:bg-neutral-700 sm:block" />
                    )}
                  </div>
                );
              })}
            </nav>
          </div>

          <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
            {/* Form Column */}
            <div className="rounded-2xl border border-neutral-200/90 bg-white p-6 sm:p-8 dark:border-neutral-800 dark:bg-neutral-900/60 lg:col-span-7">
              {formError && (
                <div
                  role="alert"
                  className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300"
                >
                  {formError}
                </div>
              )}

              {step === 1 && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-xl font-bold tracking-tight">Shipping Address</h2>
                    <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                      Where should we deliver your order?
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={address.fullName}
                      onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
                      className="focus-ring mt-2 w-full rounded-xl border border-neutral-200 bg-transparent px-4 py-3 text-sm dark:border-neutral-800"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                      Street Address
                    </label>
                    <input
                      type="text"
                      value={address.street}
                      onChange={(e) => setAddress({ ...address, street: e.target.value })}
                      className="focus-ring mt-2 w-full rounded-xl border border-neutral-200 bg-transparent px-4 py-3 text-sm dark:border-neutral-800"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                        City
                      </label>
                      <input
                        type="text"
                        value={address.city}
                        onChange={(e) => setAddress({ ...address, city: e.target.value })}
                        className="focus-ring mt-2 w-full rounded-xl border border-neutral-200 bg-transparent px-4 py-3 text-sm dark:border-neutral-800"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                        State
                      </label>
                      <input
                        type="text"
                        value={address.state}
                        onChange={(e) => setAddress({ ...address, state: e.target.value })}
                        className="focus-ring mt-2 w-full rounded-xl border border-neutral-200 bg-transparent px-4 py-3 text-sm dark:border-neutral-800"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                        Postal Code
                      </label>
                      <input
                        type="text"
                        value={address.postalCode}
                        onChange={(e) => setAddress({ ...address, postalCode: e.target.value })}
                        className="focus-ring mt-2 w-full rounded-xl border border-neutral-200 bg-transparent px-4 py-3 text-sm dark:border-neutral-800"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                        Country
                      </label>
                      <input
                        type="text"
                        value={address.country}
                        onChange={(e) => setAddress({ ...address, country: e.target.value })}
                        className="focus-ring mt-2 w-full rounded-xl border border-neutral-200 bg-transparent px-4 py-3 text-sm dark:border-neutral-800"
                      />
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="text-xl font-bold tracking-tight">Payment Method</h2>
                      <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                        Pay by UPI QR code or credit/debit card.
                      </p>
                    </div>
                    <Lock className="h-5 w-5 text-[#4F46E5]" />
                  </div>

                  {/* Method Tabs */}
                  <div className="grid grid-cols-2 gap-2 rounded-2xl bg-neutral-100 p-1.5 dark:bg-neutral-800/80">
                    <button
                      type="button"
                      onClick={() => {
                        setFormError('');
                        setPaymentMethod('QR');
                      }}
                      className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition ${
                        paymentMethod === 'QR'
                          ? 'bg-white text-[#0A0A0A] shadow-sm dark:bg-neutral-900 dark:text-white'
                          : 'text-neutral-500 hover:text-[#0A0A0A] dark:text-neutral-400 dark:hover:text-white'
                      }`}
                    >
                      <QrCode className="h-4 w-4 text-[#4F46E5]" />
                      QR Code (UPI)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFormError('');
                        setPaymentMethod('CARD');
                      }}
                      className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition ${
                        paymentMethod === 'CARD'
                          ? 'bg-white text-[#0A0A0A] shadow-sm dark:bg-neutral-900 dark:text-white'
                          : 'text-neutral-500 hover:text-[#0A0A0A] dark:text-neutral-400 dark:hover:text-white'
                      }`}
                    >
                      <CreditCard className="h-4 w-4 text-[#4F46E5]" />
                      Card
                    </button>
                  </div>

                  {paymentMethod === 'QR' ? (
                    <QrPaymentPanel
                      amount={summary.total}
                      reference={`Fastkart-${user?.name?.split(' ')[0] || 'Order'}`}
                      outcome={qrOutcome}
                      onOutcomeChange={setQrOutcome}
                    />
                  ) : (
                    <>
                      {/* Test Cards Hint */}
                      <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/70 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/30">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#4F46E5] dark:text-indigo-300">
                          Simulated Gateway Test Cards
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setCard({ ...card, cardNumber: '4242 4242 4242 4242' })
                            }
                            className="rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 transition hover:border-[#4F46E5] dark:border-indigo-800 dark:bg-neutral-900 dark:text-neutral-200"
                          >
                            4242 4242 4242 4242 (Always Succeeds)
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setCard({ ...card, cardNumber: '4000 0000 0000 0002' })
                            }
                            className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 transition hover:border-rose-500 dark:border-rose-900 dark:bg-neutral-900 dark:text-neutral-200"
                          >
                            4000 0000 0000 0002 (Always Fails)
                          </button>
                        </div>
                        <p className="mt-2 text-[11px] text-neutral-600 dark:text-neutral-400">
                          Any other valid 16-digit number simulates an 85% approval / 15% decline rate.
                        </p>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                          Cardholder Name
                        </label>
                        <input
                          type="text"
                          value={card.cardholderName}
                          onChange={(e) => setCard({ ...card, cardholderName: e.target.value })}
                          className="focus-ring mt-2 w-full rounded-xl border border-neutral-200 bg-transparent px-4 py-3 text-sm dark:border-neutral-800"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                          Card Number
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={card.cardNumber}
                          onChange={(e) =>
                            setCard({
                              ...card,
                              cardNumber: formatCardNumberInput(e.target.value),
                            })
                          }
                          placeholder="4242 4242 4242 4242"
                          className="focus-ring mt-2 w-full rounded-xl border border-neutral-200 bg-transparent px-4 py-3 font-mono text-sm tracking-wider dark:border-neutral-800"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                            Expiry (MM/YY)
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={card.expiry}
                            onChange={(e) =>
                              setCard({ ...card, expiry: formatExpiryInput(e.target.value) })
                            }
                            placeholder="12/28"
                            className="focus-ring mt-2 w-full rounded-xl border border-neutral-200 bg-transparent px-4 py-3 font-mono text-sm dark:border-neutral-800"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500">
                            CVC
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={4}
                            value={card.cvc}
                            onChange={(e) =>
                              setCard({ ...card, cvc: e.target.value.replace(/\D/g, '').slice(0, 4) })
                            }
                            placeholder="424"
                            className="focus-ring mt-2 w-full rounded-xl border border-neutral-200 bg-transparent px-4 py-3 font-mono text-sm dark:border-neutral-800"
                          />
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {step === 3 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-bold tracking-tight">Review Order</h2>
                    <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                      Confirm your delivery destination and payment details.
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                          Ship To
                        </span>
                        <button
                          type="button"
                          onClick={() => setStep(1)}
                          className="text-xs font-semibold text-[#4F46E5] hover:underline"
                        >
                          Edit
                        </button>
                      </div>
                      <p className="mt-2 text-sm font-semibold">{address.fullName}</p>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        {address.street}
                      </p>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        {address.city}, {address.state} {address.postalCode}
                      </p>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        {address.country}
                      </p>
                    </div>

                    <div className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                          Payment
                        </span>
                        <button
                          type="button"
                          onClick={() => setStep(2)}
                          className="text-xs font-semibold text-[#4F46E5] hover:underline"
                        >
                          Edit
                        </button>
                      </div>
                      {paymentMethod === 'QR' ? (
                        <>
                          <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold">
                            <QrCode className="h-4 w-4 text-[#4F46E5]" />
                            UPI QR Payment
                          </p>
                          <p className="mt-1 font-mono text-xs text-neutral-500 dark:text-neutral-400">
                            fastkart@upi
                          </p>
                          <p className="text-xs text-neutral-500 dark:text-neutral-400">
                            Instant QR verification
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="mt-2 text-sm font-semibold">{card.cardholderName}</p>
                          <p className="mt-1 font-mono text-xs text-neutral-500 dark:text-neutral-400">
                            {maskedCard}
                          </p>
                          <p className="text-xs text-neutral-500 dark:text-neutral-400">
                            Expires {card.expiry}
                          </p>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Step Navigation */}
              <div className="mt-8 flex items-center justify-between border-t border-neutral-200 pt-6 dark:border-neutral-800">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setFormError('');
                      setStep((s) => s - 1);
                    }}
                    className="focus-ring inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 px-4 py-2.5 text-sm font-semibold transition duration-150 hover:bg-neutral-100 dark:border-neutral-800 dark:hover:bg-neutral-800"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </button>
                ) : (
                  <Link
                    to="/cart"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-500 hover:text-[#0A0A0A] dark:hover:text-white"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back to Bag
                  </Link>
                )}

                {step < 3 ? (
                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    onClick={handleNext}
                    className="focus-ring inline-flex items-center gap-2 rounded-xl bg-[#0A0A0A] px-6 py-3 text-sm font-semibold text-white transition duration-150 hover:bg-neutral-800 dark:bg-white dark:text-[#0A0A0A]"
                  >
                    Continue
                    <ArrowRight className="h-4 w-4" />
                  </motion.button>
                ) : (
                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    onClick={handlePlaceOrder}
                    className="focus-ring inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] px-7 py-3 text-sm font-semibold text-white transition duration-150 hover:bg-[#4338CA]"
                  >
                    {paymentMethod === 'QR'
                      ? `Confirm QR Payment · ${formatCurrency(summary.total)}`
                      : `Place Order & Pay ${formatCurrency(summary.total)}`}
                    <ArrowRight className="h-4 w-4" />
                  </motion.button>
                )}
              </div>
            </div>

            {/* Summary Sidebar */}
            <aside className="rounded-2xl border border-neutral-200/90 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900/60 lg:col-span-5">
              <h2 className="text-lg font-bold tracking-tight">
                Bag ({items.reduce((acc, i) => acc + i.quantity, 0)} items)
              </h2>

              <ul className="mt-5 max-h-72 space-y-3 overflow-y-auto pr-1">
                {items.map((item) => (
                  <li key={item.productId} className="flex items-center gap-3">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-14 w-14 rounded-xl object-cover bg-neutral-100 dark:bg-neutral-800"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{item.name}</p>
                      <p className="text-xs text-neutral-500">Qty {item.quantity}</p>
                    </div>
                    <span className="text-sm font-semibold">
                      {formatCurrency(item.lineTotal)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 space-y-2.5 border-t border-neutral-200 pt-5 text-sm dark:border-neutral-800">
                <div className="flex justify-between text-neutral-500">
                  <span>Subtotal</span>
                  <span>{formatCurrency(summary.subtotal)}</span>
                </div>
                <div className="flex justify-between text-neutral-500">
                  <span>Tax (8%)</span>
                  <span>{formatCurrency(summary.tax)}</span>
                </div>
                <div className="flex justify-between text-neutral-500">
                  <span>Shipping</span>
                  <span>{summary.shipping === 0 ? 'Free' : formatCurrency(summary.shipping)}</span>
                </div>
                <div className="flex justify-between border-t border-neutral-200 pt-3 text-base font-extrabold dark:border-neutral-800">
                  <span>Total</span>
                  <span>{formatCurrency(summary.total)}</span>
                </div>
              </div>
            </aside>
          </div>
        </main>
      </PageTransition>
    </div>
  );
}
