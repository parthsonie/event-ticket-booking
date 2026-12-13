import { Calendar, MapPin } from "lucide-react";
import { CategoryBadge } from "./CategoryBadge.jsx";
import { CategoryArt } from "./CategoryArt.jsx";
import { SeatMeter } from "./SeatMeter.jsx";
import { StatusStamp } from "./StatusStamp.jsx";
import { getCategoryTheme } from "../lib/categoryThemes.js";
import { formatCountdown, formatEventDate, formatPaiseToRupees } from "../lib/format.js";

/**
 * Collectible Ticket card (Neon Playbill design: body + perforated stub).
 * Reads visual tokens from `categoryThemes` and exposes `data-category` + CSS variables.
 * Props: `event` (event object), `onBook` (callback when user clicks Book).
 */
export function TicketCard({ event, onBook }) {
  const theme = getCategoryTheme(event.category);
  const hasStarted = new Date(event.startsAt) <= new Date();
  const isSoldOut = event.seatsAvailable <= 0;
  const isDisabled = hasStarted || isSoldOut;

  let buttonLabel = "Book";
  if (hasStarted) buttonLabel = "Started";
  else if (isSoldOut) buttonLabel = "Sold out";

  const stateClass = hasStarted
    ? "grayscale opacity-85"
    : isSoldOut
      ? "saturate-50"
      : theme.hoverClass;

  return (
    <article
      data-category={theme.key}
      style={{
        "--card-accent": theme.accent,
        "--card-secondary": theme.secondary,
        "--card-highlight": theme.highlight,
      }}
      className={`group relative flex flex-col md:flex-row overflow-hidden rounded-3xl border-2 border-ink-950 dark:border-paper-300/30 bg-paper-50 dark:bg-ink-800 shadow-sticker transition-all duration-200 hover:shadow-sticker-lg motion-reduce:transform-none motion-reduce:transition-none ${stateClass}`}
    >
      {/* Left Ticket Body */}
      <div className="relative flex-1 p-5 sm:p-6 flex flex-col justify-between gap-4 overflow-hidden">
        <CategoryArt categoryKey={theme.key} />

        <div className="relative z-10 flex items-start justify-between gap-3">
          <CategoryBadge category={event.category} />
          {theme.scoreboardCountdown ? (
            <span
              data-scoreboard="true"
              className="rounded-md border-2 border-ink-950 bg-ink-950 px-2.5 py-0.5 font-mono text-xs font-extrabold uppercase text-acid-400 tabular-nums"
            >
              {formatCountdown(event.startsAt)}
            </span>
          ) : (
            <span className="font-mono text-xs font-bold text-ink-600 dark:text-paper-300 tabular-nums">
              {formatCountdown(event.startsAt)}
            </span>
          )}
        </div>

        <div className="relative z-10">
          {theme.key === "concert" && (
            <p
              aria-hidden="true"
              className="mb-0.5 font-serif italic text-sm text-cobalt-600 dark:text-bubblegum-400"
            >
              Front-row · Music &amp; Dance
            </p>
          )}
          <h3 className={`${theme.titleClass || "font-display text-2xl font-extrabold leading-tight tracking-tight"} text-ink-950 dark:text-paper-50`}>
            {event.name}
          </h3>
          <div className="mt-3 space-y-1.5 text-sm text-ink-600 dark:text-paper-300">
            <p className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-ink-950 dark:text-paper-100" aria-hidden="true" />
              <span>{event.venue}</span>
            </p>
            <p className="flex items-center gap-2">
              <Calendar className="h-4 w-4 shrink-0 text-ink-950 dark:text-paper-100" aria-hidden="true" />
              <span>{formatEventDate(event.startsAt)}</span>
            </p>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between pt-2">
          <span className="font-mono text-xs font-bold uppercase tracking-widest text-ink-600 dark:text-paper-300">
            {theme.metaPrefix}CODE {event.eventCode}
          </span>
          {hasStarted && <StatusStamp label="STARTED" tone="muted" />}
          {!hasStarted && isSoldOut && <StatusStamp label="SOLD OUT" tone="danger" />}
        </div>
      </div>

      {/* Perforated Divider with notches */}
      <div
        data-edge={theme.edge}
        className="relative border-t-2 md:border-t-0 md:border-l-2 border-dashed border-ink-950/60 dark:border-paper-300/40"
        aria-hidden="true"
      >
        <span className="hidden md:block absolute -top-2.5 -left-2.5 h-4 w-4 rounded-full border-2 border-ink-950 dark:border-paper-300/40 bg-paper-50 dark:bg-ink-950" />
        <span className="hidden md:block absolute -bottom-2.5 -left-2.5 h-4 w-4 rounded-full border-2 border-ink-950 dark:border-paper-300/40 bg-paper-50 dark:bg-ink-950" />
      </div>

      {/* Right Ticket Stub */}
      <div
        className={`md:w-52 p-5 sm:p-6 ${theme.stubBgClass} rounded-b-3xl md:rounded-bl-none md:rounded-r-3xl flex flex-col justify-between gap-4`}
      >
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-ink-600 dark:text-paper-300">
              {theme.stubLabel}
            </p>
            {theme.showQrStub && (
              <svg
                data-qr-decorative="true"
                aria-hidden="true"
                className="h-6 w-6 shrink-0 text-ink-950 dark:text-paper-50"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <rect x="2" y="2" width="7" height="7" />
                <rect x="15" y="2" width="7" height="7" />
                <rect x="2" y="15" width="7" height="7" />
                <rect x="11" y="11" width="3" height="3" />
                <rect x="16" y="15" width="6" height="2" />
                <rect x="15" y="19" width="7" height="3" />
              </svg>
            )}
          </div>
          <span className="inline-block rounded-xl border-2 border-ink-950 bg-sun-400 px-3 py-1 font-mono text-lg font-extrabold text-ink-950 tabular-nums -rotate-1">
            {formatPaiseToRupees(event.ticketPrice)}
          </span>
        </div>

        <SeatMeter seatsAvailable={event.seatsAvailable} variant={theme.meterVariant || "default"} />

        <button
          type="button"
          disabled={isDisabled}
          aria-disabled={isDisabled ? "true" : "false"}
          onClick={() => onBook(event)}
          className={`w-full min-h-[44px] rounded-full border-2 border-ink-950 px-4 py-2 font-display text-sm font-extrabold uppercase tracking-wide transition-transform ${
            isDisabled
              ? "cursor-not-allowed bg-paper-300 text-ink-600"
              : "bg-tangerine-500 text-ink-950 shadow-[3px_3px_0_0_#100E1B] hover:brightness-105 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
          }`}
        >
          {buttonLabel}
        </button>
      </div>
    </article>
  );
}
