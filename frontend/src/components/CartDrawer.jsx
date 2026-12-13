import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { getCategoryTheme } from "../lib/categoryThemes.js";
import { formatEventDate, formatPaiseToRupees } from "../lib/format.js";

/**
 * Slide-over Cart Drawer (bottom-sheet on mobile) styled in Neon Playbill.
 * Mini ticket rows inherit the category accent colour from `categoryThemes.js`.
 */
export function CartDrawer({ isOpen, onClose, items, onUpdateQuantity, onRemove, onCheckout }) {
  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.event.ticketPrice * item.tickets, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-ink-950/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
    >
      <div className="flex w-full sm:max-w-md max-h-[90vh] sm:max-h-full flex-col rounded-t-3xl sm:rounded-t-none sm:rounded-l-3xl border-2 border-ink-950 bg-paper-50 dark:bg-ink-950 shadow-sticker-lg">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-ink-950 p-5">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-tangerine-500" aria-hidden="true" />
            <h2 id="cart-drawer-title" className="font-display text-2xl font-extrabold">
              Your Ticket Bag
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-ink-950 bg-paper-100 text-ink-950 hover:bg-paper-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            <div className="rounded-3xl border-2 border-dashed border-ink-950 bg-paper-100/70 dark:bg-ink-800 p-8 text-center">
              <p className="font-display text-xl font-extrabold">
                Your cart is as empty as an off-night stadium.
              </p>
              <p className="mt-2 text-sm text-ink-600 dark:text-paper-300">
                Pick an upcoming show and tap Book to add tickets here.
              </p>
            </div>
          ) : (
            items.map(({ event, tickets }) => {
              const theme = getCategoryTheme(event.category);
              const maxAllowed = Math.min(10, Math.max(1, event.seatsAvailable));
              return (
                <div
                  key={event.id}
                  data-category={theme.key}
                  style={{ borderLeftColor: theme.accent, borderLeftWidth: "8px" }}
                  className="rounded-2xl border-2 border-ink-950 bg-paper-50 dark:bg-ink-800 p-4 shadow-[3px_3px_0_0_#100E1B]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-ink-600 dark:text-paper-300">
                        {event.category} · {event.eventCode}
                      </p>
                      <h3 className="font-display text-lg font-extrabold leading-tight">
                        {event.name}
                      </h3>
                      <p className="text-xs text-ink-600 dark:text-paper-300">
                        {formatEventDate(event.startsAt)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemove(event.id)}
                      aria-label={`Remove ${event.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-ink-950 bg-paper-100 text-signal-600 hover:bg-signal-600 hover:text-paper-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(event.id, tickets - 1)}
                        disabled={tickets <= 1}
                        aria-label={`Decrease quantity for ${event.name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-ink-950 bg-paper-100 text-ink-950 disabled:opacity-40"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="font-mono text-sm font-extrabold tabular-nums w-6 text-center">
                        {tickets}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(event.id, tickets + 1)}
                        disabled={tickets >= maxAllowed}
                        aria-label={`Increase quantity for ${event.name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-ink-950 bg-paper-100 text-ink-950 disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <span className="font-mono text-sm font-extrabold tabular-nums">
                      {formatPaiseToRupees(event.ticketPrice * tickets)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t-2 border-ink-950 bg-paper-100 dark:bg-ink-800 p-5 space-y-3">
            <div className="flex items-center justify-between font-mono text-sm font-bold">
              <span>Subtotal</span>
              <span className="text-lg font-extrabold tabular-nums">
                {formatPaiseToRupees(subtotal)}
              </span>
            </div>
            <button
              type="button"
              onClick={onCheckout}
              className="w-full min-h-[48px] rounded-full border-2 border-ink-950 bg-tangerine-500 px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wide text-ink-950 shadow-sticker hover:brightness-105"
            >
              Proceed to Checkout
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
