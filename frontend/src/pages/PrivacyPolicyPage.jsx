import { ShieldCheck, X } from "lucide-react";

const POLICY_SECTIONS = [
  {
    title: "1. What we collect (Demo Notice)",
    body: "This is a sample Privacy Policy for the Encore demo application. We collect only the attendee name, email address, and 10-digit mobile number needed to issue your event tickets.",
  },
  {
    title: "2. Payment information",
    body: "No real payment is taken. We only record your chosen payment-method label (such as UPI, Card, or Cash) on the order. We never ask for, process, or store card numbers, CVVs, or UPI PINs.",
  },
  {
    title: "3. Booking & cancellation",
    body: "Your booking details are visible only to your logged-in account. You may cancel eligible bookings before an event starts from My Bookings.",
  },
];

export function PrivacyPolicyContent() {
  return (
    <div className="space-y-4 text-sm text-ink-600 dark:text-paper-300">
      <div className="inline-flex items-center gap-2 rounded-full border-2 border-ink-950 bg-sun-400 px-3 py-1 font-mono text-xs font-extrabold uppercase text-ink-950">
        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
        <span>Sample Demo Policy</span>
      </div>
      {POLICY_SECTIONS.map((sec) => (
        <div key={sec.title}>
          <h3 className="font-display text-base font-extrabold text-ink-950 dark:text-paper-50">
            {sec.title}
          </h3>
          <p className="mt-1 leading-relaxed">{sec.body}</p>
        </div>
      ))}
    </div>
  );
}

export function PrivacyPolicyModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-modal-title"
    >
      <div className="w-full max-w-lg rounded-3xl border-2 border-ink-950 bg-paper-50 dark:bg-ink-800 p-6 shadow-sticker-lg">
        <div className="flex items-center justify-between gap-4 border-b-2 border-ink-950 pb-3">
          <h2 id="privacy-modal-title" className="font-display text-2xl font-extrabold">
            Privacy Policy
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close privacy policy"
            className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-ink-950 bg-paper-100 text-ink-950"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-4">
          <PrivacyPolicyContent />
        </div>
      </div>
    </div>
  );
}

export function PrivacyPolicyPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 sm:px-6 py-10">
      <div className="rounded-3xl border-2 border-ink-950 bg-paper-50 dark:bg-ink-800 p-6 sm:p-8 shadow-sticker">
        <h1 className="font-display text-3xl font-extrabold mb-4">Privacy Policy</h1>
        <PrivacyPolicyContent />
      </div>
    </main>
  );
}
