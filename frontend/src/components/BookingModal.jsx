import { useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import { formatPaiseToRupees } from "../lib/format.js";

/**
 * Modal / bottom-sheet for choosing ticket count (1..seatsAvailable)
 * and confirming a booking with a live price breakdown.
 */
export function BookingModal({
  event,
  onClose,
  onConfirm,
  isSubmitting,
  error,
  confirmLabel = "Confirm Booking",
}) {
  const [tickets, setTickets] = useState(1);
  const maxTickets = Math.max(1, event.seatsAvailable);
  const totalPaise = event.ticketPrice * tickets;

  function decrease() {
    setTickets((prev) => Math.max(1, prev - 1));
  }

  function increase() {
    setTickets((prev) => Math.min(maxTickets, prev + 1));
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink-950/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="w-full max-w-md rounded-3xl border-2 border-ink-950 bg-paper-50 dark:bg-ink-800 p-6 shadow-sticker-lg">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-ink-600 dark:text-paper-300">
              {event.eventCode}
            </p>
            <h2
              id="booking-modal-title"
              className="mt-1 font-display text-2xl font-extrabold text-ink-950 dark:text-paper-50"
            >
              {event.name}
            </h2>
            <p className="text-sm text-ink-600 dark:text-paper-300">{event.venue}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking modal"
            className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-ink-950 bg-paper-100 text-ink-950 hover:bg-paper-300"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-6 rounded-2xl border-2 border-ink-950 bg-paper-100 dark:bg-ink-950/40 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-ink-950 dark:text-paper-50">
              How many tickets?
            </span>
            <span className="font-mono text-xs font-bold text-ink-600 dark:text-paper-300">
              {event.seatsAvailable} available
            </span>
          </div>

          <div className="mt-4 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={decrease}
              disabled={tickets <= 1 || isSubmitting}
              aria-label="Decrease tickets"
              className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-ink-950 bg-paper-50 text-ink-950 disabled:opacity-40"
            >
              <Minus className="h-4 w-4" />
            </button>

            <span className="font-display text-3xl font-extrabold text-ink-950 dark:text-paper-50 tabular-nums">
              {tickets}
            </span>

            <button
              type="button"
              onClick={increase}
              disabled={tickets >= maxTickets || isSubmitting}
              aria-label="Increase tickets"
              className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-ink-950 bg-paper-50 text-ink-950 disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <p className="mt-4 border-t-2 border-dashed border-ink-950/30 pt-3 text-center font-mono text-sm font-bold text-ink-950 dark:text-paper-50 tabular-nums">
            {tickets} × {formatPaiseToRupees(event.ticketPrice)} = {formatPaiseToRupees(totalPaise)}
          </p>
        </div>

        {error && (
          <p
            role="alert"
            aria-live="polite"
            className="mt-4 rounded-xl border-2 border-signal-600 bg-signal-600/10 px-4 py-2 text-sm font-semibold text-signal-600"
          >
            {error}
          </p>
        )}

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="min-h-[44px] flex-1 rounded-full border-2 border-ink-950 bg-paper-100 px-4 py-2 font-display text-sm font-bold text-ink-950"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(tickets)}
            disabled={isSubmitting}
            className="min-h-[44px] flex-[2] rounded-full border-2 border-ink-950 bg-tangerine-500 px-4 py-2 font-display text-sm font-extrabold uppercase tracking-wide text-ink-950 shadow-[3px_3px_0_0_#100E1B] hover:brightness-105 disabled:opacity-60"
          >
            {isSubmitting ? "Please wait..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
