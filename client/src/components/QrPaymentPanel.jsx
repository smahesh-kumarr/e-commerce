import { useEffect, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { QrCode, Copy, Check, Clock, ShieldCheck } from 'lucide-react';
import { formatCurrency } from '../utils/format';

export default function QrPaymentPanel({
  amount,
  reference = 'FastkartOrder',
  outcome,
  onOutcomeChange,
}) {
  const [copied, setCopied] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(300);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const upiId = 'fastkart@upi';
  const qrUri = `upi://pay?pa=${upiId}&pn=Fastkart&am=${Number(amount || 0).toFixed(
    2
  )}&cu=INR&tn=${encodeURIComponent(reference)}`;

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center rounded-2xl border border-neutral-200 bg-[#FAFAFA] p-6 text-center dark:border-neutral-800 dark:bg-neutral-950/60">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#4F46E5]">
          <QrCode className="h-4 w-4" />
          Scan & Pay via UPI QR
        </div>

        <p className="mt-2 text-2xl font-extrabold tracking-tight">
          {formatCurrency(amount)}
        </p>

        <div className="mt-4 inline-flex rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
          <QRCodeCanvas
            value={qrUri}
            size={184}
            level="M"
            bgColor="#FFFFFF"
            fgColor="#0A0A0A"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
          <span className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1 font-mono font-semibold text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
            {upiId}
          </span>
          <button
            type="button"
            onClick={handleCopyUpi}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 font-semibold text-neutral-600 transition hover:border-[#4F46E5] hover:text-[#4F46E5] dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-500" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy UPI ID
              </>
            )}
          </button>
        </div>

        <div className="mt-4 flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
          <Clock className="h-3.5 w-3.5 text-[#4F46E5]" />
          <span>
            QR valid for <strong className="font-mono">{mins}:{secs}</strong> · Works with GPay, PhonePe, Paytm, BHIM
          </span>
        </div>
      </div>

      {/* Simulated Gateway Outcome Selector */}
      <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/70 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/30">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#4F46E5] dark:text-indigo-300">
          <ShieldCheck className="h-4 w-4" />
          Simulated QR Payment Outcome
        </div>
        <div className="mt-2.5 grid grid-cols-3 gap-2">
          {[
            { id: 'SUCCESS', label: 'Always Succeeds' },
            { id: 'AUTO', label: 'Random (85%)' },
            { id: 'FAIL', label: 'Always Fails' },
          ].map((opt) => {
            const active = outcome === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onOutcomeChange(opt.id)}
                className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'border-[#4F46E5] bg-[#4F46E5] text-white'
                    : 'border-indigo-200 bg-white text-neutral-700 hover:border-[#4F46E5] dark:border-indigo-800 dark:bg-neutral-900 dark:text-neutral-200'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[11px] text-neutral-600 dark:text-neutral-400">
          Scan the QR code with any UPI app, then continue to review & verify payment.
        </p>
      </div>
    </div>
  );
}
