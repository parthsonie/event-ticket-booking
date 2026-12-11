import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Search, SlidersHorizontal } from "lucide-react";
import { eventsApi, bookingsApi } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { MarqueeStrip } from "../components/MarqueeStrip.jsx";
import { TicketCard } from "../components/TicketCard.jsx";
import { BookingModal } from "../components/BookingModal.jsx";
import { formatPaiseToRupees } from "../lib/format.js";

const CATEGORIES = ["", "concert", "conference", "sports", "theatre"];

/**
 * Main Events dashboard: Aurora hero, search & filter bar, MarqueeStrip,
 * Collectible Ticket grid, and BookingModal flow.
 */
export function EventsPage() {
  const { token } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [venue, setVenue] = useState("");
  const [minRupees, setMinRupees] = useState("");
  const [maxRupees, setMaxRupees] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const [selectedEvent, setSelectedEvent] = useState(null);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [confirmedBanner, setConfirmedBanner] = useState(null);

  async function fetchEvents() {
    setLoading(true);
    setError("");
    try {
      const params = {
        name,
        category,
        venue,
        minPrice: minRupees !== "" ? Math.round(Number(minRupees) * 100) : undefined,
        maxPrice: maxRupees !== "" ? Math.round(Number(maxRupees) * 100) : undefined,
        from: fromDate ? new Date(`${fromDate}T00:00:00`).toISOString() : undefined,
        to: toDate ? new Date(`${toDate}T23:59:59`).toISOString() : undefined,
      };
      const data = await eventsApi.search(params, token);
      setEvents(data.events || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Debounce search by 300ms so we don't fire an API call on every keystroke.
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEvents();
    }, 300);
    return () => clearTimeout(timer);
  }, [name, category, venue, minRupees, maxRupees, fromDate, toDate, token]);

  async function handleConfirmBooking(tickets) {
    if (!selectedEvent) return;
    setBookingSubmitting(true);
    setBookingError("");
    try {
      const data = await bookingsApi.book(selectedEvent.id, tickets, token);
      setConfirmedBanner(data.booking);
      setSelectedEvent(null);
      await fetchEvents();
    } catch (err) {
      setBookingError(err.message);
    } finally {
      setBookingSubmitting(false);
    }
  }

  return (
    <div>
      {/* Aurora Hero */}
      <section
        className="relative overflow-hidden bg-ink-950 text-paper-50 px-4 sm:px-6 py-12 sm:py-16"
        style={{ backgroundImage: "var(--grad-aurora)" }}
      >
        <div className="mx-auto max-w-[1240px]">
          <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl font-extrabold leading-[0.95] tracking-tight max-w-3xl">
            Find your next <span className="font-serif italic text-tangerine-500">night</span> out.
          </h1>
          <p className="mt-4 max-w-xl text-base text-paper-100/85">
            Live concerts, tech conferences, championship sports, and theatre—grab your seat before the curtain rises.
          </p>

          {/* Search Pill */}
          <div className="mt-8 flex flex-col sm:flex-row gap-3 max-w-3xl">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-ink-600"
                aria-hidden="true"
              />
              <input
                type="search"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Search events by name..."
                aria-label="Search events by name"
                className="w-full min-h-[48px] rounded-full border-2 border-ink-950 bg-paper-50 pl-12 pr-4 text-ink-950 shadow-sticker focus:outline-none focus:ring-4 focus:ring-cobalt-600/50"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowFilters((prev) => !prev)}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border-2 border-ink-950 bg-sun-400 px-5 font-display text-sm font-extrabold text-ink-950 shadow-sticker"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <span>Filters</span>
            </button>
          </div>

          {/* Category Sticker Chips */}
          <div className="mt-5 flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat || "all"}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`min-h-[38px] rounded-full border-2 border-ink-950 px-4 text-xs font-extrabold uppercase tracking-wider transition-transform ${
                    active
                      ? "bg-tangerine-500 text-ink-950 -rotate-1"
                      : "bg-paper-50 text-ink-950 hover:bg-paper-100"
                  }`}
                >
                  {cat || "All"}
                </button>
              );
            })}
          </div>

          {/* Expandable Filters */}
          {showFilters && (
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 rounded-3xl border-2 border-ink-950 bg-paper-50 p-4 text-ink-950 shadow-sticker">
              <input
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="Venue..."
                aria-label="Filter by venue"
                className="min-h-[42px] rounded-xl border-2 border-ink-950 bg-paper-100 px-3 text-sm"
              />
              <input
                type="number"
                min="0"
                value={minRupees}
                onChange={(e) => setMinRupees(e.target.value)}
                placeholder="Min price (₹)"
                aria-label="Minimum price in rupees"
                className="min-h-[42px] rounded-xl border-2 border-ink-950 bg-paper-100 px-3 text-sm"
              />
              <input
                type="number"
                min="0"
                value={maxRupees}
                onChange={(e) => setMaxRupees(e.target.value)}
                placeholder="Max price (₹)"
                aria-label="Maximum price in rupees"
                className="min-h-[42px] rounded-xl border-2 border-ink-950 bg-paper-100 px-3 text-sm"
              />
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                aria-label="From date"
                className="min-h-[42px] rounded-xl border-2 border-ink-950 bg-paper-100 px-3 text-sm"
              />
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                aria-label="To date"
                className="min-h-[42px] rounded-xl border-2 border-ink-950 bg-paper-100 px-3 text-sm"
              />
            </div>
          )}
        </div>
      </section>

      <MarqueeStrip />

      {/* Main Content */}
      <main className="mx-auto max-w-[1240px] px-4 sm:px-6 py-10">
        {confirmedBanner && (
          <div
            role="status"
            className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-3xl border-2 border-ink-950 bg-acid-400 p-5 text-ink-950 shadow-sticker"
          >
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-display text-lg font-extrabold">
                  Tickets confirmed! ({confirmedBanner.tickets} ×{" "}
                  {confirmedBanner.event?.name})
                </p>
                <p className="font-mono text-sm font-bold">
                  Total paid: {formatPaiseToRupees(confirmedBanner.totalPrice)}
                </p>
              </div>
            </div>
            <Link
              to="/bookings"
              className="rounded-full border-2 border-ink-950 bg-paper-50 px-4 py-2 font-display text-sm font-extrabold"
            >
              View My Bookings
            </Link>
          </div>
        )}

        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold">
            Upcoming Shows
          </h2>
          <span className="font-mono text-sm font-bold text-ink-600 dark:text-paper-300 tabular-nums">
            {events.length} {events.length === 1 ? "event" : "events"}
          </span>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-3xl border-2 border-signal-600 bg-signal-600/10 p-6 font-semibold text-signal-600"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-56 animate-pulse rounded-3xl border-2 border-ink-950/20 bg-paper-100 dark:bg-ink-800"
              />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-ink-950 bg-paper-100/60 dark:bg-ink-800 p-12 text-center">
            <p className="font-display text-2xl font-extrabold">
              This show has left the building.
            </p>
            <p className="mt-2 text-ink-600 dark:text-paper-300">
              No upcoming events match your current search or filters.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {events.map((event) => (
              <TicketCard
                key={event.id}
                event={event}
                onBook={(ev) => {
                  setBookingError("");
                  setSelectedEvent(ev);
                }}
              />
            ))}
          </div>
        )}
      </main>

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onConfirm={handleConfirmBooking}
          isSubmitting={bookingSubmitting}
          error={bookingError}
        />
      )}
    </div>
  );
}
