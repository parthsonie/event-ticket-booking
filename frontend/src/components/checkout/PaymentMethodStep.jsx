import { Banknote, Building2, Check, CreditCard, Smartphone, Wallet } from "lucide-react";
import { formatPaiseToRupees } from "../../lib/format.js";

const PAYMENT_OPTIONS = [
  {
    id: "PHONEPE",
    label: "PhonePe",
    Icon: Smartphone,
    info: "Selected PhonePe (demo mode — no UPI redirect or PIN required).",
  },
  {
    id: "PAYTM",
    label: "Paytm",
    Icon: Smartphone,
    info: "Selected Paytm (demo mode — no wallet login or OTP required).",
  },
  {
    id: "GOOGLE_PAY",
    label: "Google Pay",
    Icon: Smartphone,
    info: "Selected Google Pay (demo mode — instant confirmation).",
  },
  {
    id: "UPI",
    label: "Other UPI",
    Icon: Smartphone,
    info: "Selected Other UPI (demo mode — no UPI ID collected).",
  },
  {
    id: "CARD",
    label: "Card",
    Icon: CreditCard,
    info: "Selected Credit / Debit Card (demo mode — no card number or CVV collected).",
  },
  {
    id: "NET_BANKING",
    label: "Net banking",
    Icon: Building2,
    info: "Selected Net banking (demo mode — no bank login required).",
  },
  {
    id: "CASH",
    label: "Cash",
    Icon: Banknote,
    info: "Pay at the venue when you collect your ticket.",
  },
];

/**
 * Payment-method selection screen (no gateway, no card/PIN inputs).
 */
export function PaymentMethodStep({
  selectedMethod,
  onSelectMethod,
  grandTotal,
  onBack,
  onConfirm,
  isSubmitting,
  error,
}) {
  const activeOption = PAYMENT_OPTIONS.find((opt) => opt.id === selectedMethod);

  return (
    <section className="rounded-3xl border-2 border-ink-950 bg-paper-50 dark:bg-ink-800 p-6 shadow-sticker space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-2xl font-extrabold">Choose Payment Method</h2>
        <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink-950 bg-sun-400 px-3 py-1 font-mono text-xs font-extrabold uppercase text-ink-950">
          <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
          Demo project, no real payment is taken
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {PAYMENT_OPTIONS.map(({ id, label, Icon }) => {
          const isSelected = selectedMethod === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectMethod(id)}
              aria-pressed={isSelected}
              className={`flex items-center justify-between gap-3 rounded-2xl border-2 border-ink-950 p-4 text-left transition-all ${
                isSelected
                  ? "-translate-y-0.5 bg-acid-400 text-ink-950 shadow-sticker"
                  : "bg-paper-100 dark:bg-ink-950/40 text-ink-950 dark:text-paper-50 hover:bg-paper-300/60"
              }`}
            >
              <span className="flex items-center gap-2.5 font-display text-base font-extrabold">
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </span>
              {isSelected && (
                <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-ink-950 bg-ink-950 text-paper-50">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {activeOption && (
        <p
          aria-live="polite"
          className="rounded-2xl border-2 border-ink-950 bg-paper-100 dark:bg-ink-950/40 px-4 py-3 text-sm font-semibold"
        >
          {activeOption.info}
        </p>
      )}

      {error && (
        <p
          role="alert"
          aria-live="polite"
          className="rounded-2xl border-2 border-signal-600 bg-signal-600/10 px-4 py-3 text-sm font-semibold text-signal-600"
        >
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t-2 border-dashed border-ink-950/30 pt-4">
        <div>
          <p className="font-mono text-xs uppercase text-ink-600 dark:text-paper-300">Total Payable</p>
          <p className="font-mono text-2xl font-extrabold tabular-nums">
            {formatPaiseToRupees(grandTotal)}
          </p>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onBack}
            disabled={isSubmitting}
            className="min-h-[44px] rounded-full border-2 border-ink-950 bg-paper-100 px-5 font-display text-sm font-bold text-ink-950"
          >
            Back
          </button>
          <button
            type="button"
            disabled={!selectedMethod || isSubmitting}
            onClick={onConfirm}
            className="min-h-[48px] rounded-full border-2 border-ink-950 bg-tangerine-500 px-6 font-display text-sm font-extrabold uppercase tracking-wide text-ink-950 shadow-sticker hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? "Confirming..." : "Confirm booking"}
          </button>
        </div>
      </div>
    </section>
  );
}
