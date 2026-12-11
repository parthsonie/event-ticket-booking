import { useState } from "react";
import { Calendar, MapPin, Ticket } from "lucide-react";
import { CategoryBadge } from "./CategoryBadge.jsx";
import { StatusStamp } from "./StatusStamp.jsx";
import { formatEventDate, formatPaiseToRupees } from "../lib/format.js";

/**
 * Displays a single booking in the user's "My Bookings" wallet.
 * Confirmed bookings are full-colour; cancelled bookings are desaturated with a VOID stamp.
 */
export function BookingWalletCard({ booking, onCancel, isCancelling = false }) {
  const [confirming, setConfirming] = useState(false);

  const isCancelled = booking.status === "CANCELLED";
  const hasStarted = new Date(booking.event.startsAt) <= new Date();
  const canCancel = !isCancelled && !hasStarted;

  return (
    <article
      className={`rounded-3xl border-2 border-ink-950 p-5 sm:p-6 transition-all ${
        isCancelled
          ? "border-dashed bg-paper-100/70 dark:bg-ink-800/50 opacity-75 grayscale"
          : "bg-paper-50 dark:bg-ink-800 shadow-sticker"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <CategoryBadge category={booking.event.category} />
          <span className="font-mono text-xs font-bold uppercase text-ink-600 dark:text-paper-300">
            {booking.event.eventCode}
          </span>
        </div>

        {isCancelled ? (
          <StatusStamp label="VOID" tone="danger" />
        ) : (
          <span className="inline-block rounded-full border-2 border-ink-950 bg-acid-400 px-3 py-0.5 font-mono text-xs font-extrabold uppercase text-ink-950">
            CONFIRMED
          </span>
        )}
      </div>

      <div className="mt-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h3 className="font-display text-2xl font-extrabold text-ink-950 dark:text-paper-50">
            {booking.event.name}
          </h3>
          <div className="mt-2 space-y-1 text-sm text-ink-600 dark:text-paper-300">
            <p className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{booking.event.venue}</span>
            </p>
            <p className="flex items-center gap-2">
              <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{formatEventDate(booking.event.startsAt)}</span>
            </p>
            <p className="flex items-center gap-2 font-mono font-bold text-ink-950 dark:text-paper-100 tabular-nums">
              <Ticket className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"} ·{" "}
                {formatPaiseToRupees(booking.totalPrice)}
              </span>
            </p>
          </div>
        </div>

        {canCancel && (
          <div className="flex items-center gap-2">
            {!confirming ? (
              <button
                type="button"
                onClick={() => setConfirming(true)}
                className="min-h-[44px] rounded-full border-2 border-ink-950 bg-paper-100 px-4 py-2 font-display text-sm font-bold text-signal-600 hover:bg-signal-600 hover:text-paper-50"
              >
                Cancel Booking
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  disabled={isCancelling}
                  className="min-h-[44px] rounded-full border-2 border-ink-950 bg-paper-100 px-4 py-2 font-display text-xs font-bold text-ink-950"
                >
                  Keep
                </button>
                <button
                  type="button"
                  onClick={() => onCancel(booking.id)}
                  disabled={isCancelling}
                  className="min-h-[44px] rounded-full border-2 border-ink-950 bg-signal-600 px-4 py-2 font-display text-xs font-extrabold uppercase text-paper-50"
                >
                  {isCancelling ? "Cancelling..." : "Confirm Cancel"}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
