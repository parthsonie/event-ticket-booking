import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { bookingsApi } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { BookingWalletCard } from "../components/BookingWalletCard.jsx";

/**
 * "My Bookings" wallet page listing the logged-in user's bookings
 * with two-step cancellation for eligible bookings.
 */
export function MyBookingsPage() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState(null);

  async function loadBookings() {
    setLoading(true);
    setError("");
    try {
      const data = await bookingsApi.myBookings(token);
      setBookings(data.bookings || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBookings();
  }, [token]);

  async function handleCancel(bookingId) {
    setCancellingId(bookingId);
    setError("");
    try {
      await bookingsApi.cancel(bookingId, token);
      await loadBookings();
    } catch (err) {
      setError(err.message);
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <main className="mx-auto max-w-[1000px] px-4 sm:px-6 py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-widest text-ink-600 dark:text-paper-300">
            Ticket Wallet
          </p>
          <h1 className="mt-1 font-display text-4xl font-extrabold">My Bookings</h1>
        </div>
        <Link
          to="/"
          className="rounded-full border-2 border-ink-950 bg-paper-100 px-4 py-2 font-display text-sm font-bold text-ink-950"
        >
          Browse Events
        </Link>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 rounded-2xl border-2 border-signal-600 bg-signal-600/10 p-4 font-semibold text-signal-600"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-40 animate-pulse rounded-3xl border-2 border-ink-950/20 bg-paper-100 dark:bg-ink-800"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-ink-950 bg-paper-100/60 dark:bg-ink-800 p-12 text-center">
          <p className="font-display text-2xl font-extrabold">Your wallet is empty.</p>
          <p className="mt-2 text-ink-600 dark:text-paper-300">
            Book your first event to see your digital ticket stubs here.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {bookings.map((booking) => (
            <BookingWalletCard
              key={booking.id}
              booking={booking}
              onCancel={handleCancel}
              isCancelling={cancellingId === booking.id}
            />
          ))}
        </div>
      )}
    </main>
  );
}
