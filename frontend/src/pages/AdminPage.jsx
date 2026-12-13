import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { eventsApi } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { formatEventDate, formatPaiseToRupees } from "../lib/format.js";
import { AdminCouponsSection } from "../components/AdminCouponsSection.jsx";

const EMPTY_FORM = {
  eventCode: "",
  name: "",
  venue: "",
  category: "concert",
  startsAt: "",
  priceRupees: "",
  seatsAvailable: "",
};

/**
 * Calmer "Backstage" Admin panel for creating, editing, deleting events,
 * and adding seats to existing events.
 */
export function AdminPage() {
  const { token } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [seatInputs, setSeatInputs] = useState({});

  async function loadEvents() {
    setLoading(true);
    try {
      const data = await eventsApi.listUpcoming(token);
      setEvents(data.events || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEvents();
  }, [token]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const payload = {
      eventCode: form.eventCode,
      name: form.name,
      venue: form.venue,
      category: form.category,
      startsAt: new Date(form.startsAt).toISOString(),
      ticketPrice: Math.round(Number(form.priceRupees) * 100),
      seatsAvailable: Number(form.seatsAvailable),
    };

    try {
      if (editingId) {
        await eventsApi.update(editingId, payload, token);
      } else {
        await eventsApi.create(payload, token);
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      await loadEvents();
    } catch (err) {
      setError(err.message);
    }
  }

  function startEdit(ev) {
    setEditingId(ev.id);
    setForm({
      eventCode: ev.eventCode,
      name: ev.name,
      venue: ev.venue,
      category: ev.category,
      startsAt: new Date(ev.startsAt).toISOString().slice(0, 16),
      priceRupees: String(ev.ticketPrice / 100),
      seatsAvailable: String(ev.seatsAvailable),
    });
  }

  async function handleDelete(id) {
    setError("");
    try {
      await eventsApi.remove(id, token);
      await loadEvents();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAddSeats(id) {
    const seats = Number(seatInputs[id] || 0);
    setError("");
    try {
      await eventsApi.addSeats(id, seats, token);
      setSeatInputs((prev) => ({ ...prev, [id]: "" }));
      await loadEvents();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="bg-ink-950 text-paper-50 px-4 sm:px-6 py-8 border-b-2 border-ink-950">
        <div className="mx-auto max-w-[1240px]">
          <p className="font-mono text-xs font-bold uppercase tracking-widest text-lilac-300">
            Backstage Control
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-extrabold">
            Admin Event Manager
          </h1>
        </div>
      </div>

      <main className="mx-auto max-w-[1240px] px-4 sm:px-6 py-8 space-y-8">
        {error && (
          <div
            role="alert"
            className="rounded-2xl border-2 border-signal-600 bg-signal-600/10 p-4 font-semibold text-signal-600"
          >
            {error}
          </div>
        )}

        {/* Create / Edit Event Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border-2 border-ink-950 bg-paper-50 dark:bg-ink-800 p-6 shadow-sticker space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-extrabold">
              {editingId ? "Update Event" : "Create New Event"}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(EMPTY_FORM);
                }}
                className="text-sm font-bold underline"
              >
                Cancel edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <input
              required
              placeholder="Event code (e.g. ROC-27)"
              value={form.eventCode}
              onChange={(e) => setForm({ ...form, eventCode: e.target.value })}
              className="min-h-[42px] rounded-xl border-2 border-ink-950 bg-paper-100 px-3 text-sm text-ink-950"
            />
            <input
              required
              placeholder="Event name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="min-h-[42px] rounded-xl border-2 border-ink-950 bg-paper-100 px-3 text-sm text-ink-950"
            />
            <input
              required
              placeholder="Venue"
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
              className="min-h-[42px] rounded-xl border-2 border-ink-950 bg-paper-100 px-3 text-sm text-ink-950"
            />
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="min-h-[42px] rounded-xl border-2 border-ink-950 bg-paper-100 px-3 text-sm text-ink-950"
            >
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
            <input
              required
              type="datetime-local"
              value={form.startsAt}
              onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
              className="min-h-[42px] rounded-xl border-2 border-ink-950 bg-paper-100 px-3 text-sm text-ink-950"
            />
            <input
              required
              type="number"
              min="0"
              placeholder="Price in ₹ (e.g. 1500)"
              value={form.priceRupees}
              onChange={(e) => setForm({ ...form, priceRupees: e.target.value })}
              className="min-h-[42px] rounded-xl border-2 border-ink-950 bg-paper-100 px-3 text-sm text-ink-950"
            />
            <input
              required
              type="number"
              min="0"
              placeholder="Seats available"
              value={form.seatsAvailable}
              onChange={(e) => setForm({ ...form, seatsAvailable: e.target.value })}
              className="min-h-[42px] rounded-xl border-2 border-ink-950 bg-paper-100 px-3 text-sm text-ink-950"
            />
            <button
              type="submit"
              className="min-h-[42px] rounded-full border-2 border-ink-950 bg-tangerine-500 px-5 font-display text-sm font-extrabold uppercase text-ink-950"
            >
              {editingId ? "Save Changes" : "Add Event"}
            </button>
          </div>
        </form>

        {/* Events Table */}
        <div className="overflow-x-auto rounded-3xl border-2 border-ink-950 bg-paper-50 dark:bg-ink-800 shadow-sticker">
          <table className="w-full text-left text-sm">
            <thead className="border-b-2 border-ink-950 bg-ink-950 text-paper-50 font-mono text-xs uppercase">
              <tr>
                <th className="p-4">Code</th>
                <th className="p-4">Event</th>
                <th className="p-4">Date</th>
                <th className="p-4">Price</th>
                <th className="p-4">Seats</th>
                <th className="p-4">Add Seats</th>
                <th className="p-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-6 text-center">
                    Loading events...
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-ink-600">
                    No upcoming events yet.
                  </td>
                </tr>
              ) : (
                events.map((ev) => (
                  <tr
                    key={ev.id}
                    className="border-b border-paper-300 odd:bg-paper-50 even:bg-paper-100/60 dark:odd:bg-ink-800 dark:even:bg-ink-950/30"
                  >
                    <td className="p-4 font-mono font-bold">{ev.eventCode}</td>
                    <td className="p-4 font-bold">
                      {ev.name}
                      <span className="block text-xs font-normal text-ink-600 dark:text-paper-300">
                        {ev.venue} · {ev.category}
                      </span>
                    </td>
                    <td className="p-4 text-xs">{formatEventDate(ev.startsAt)}</td>
                    <td className="p-4 font-mono font-bold tabular-nums">
                      {formatPaiseToRupees(ev.ticketPrice)}
                    </td>
                    <td className="p-4 font-mono font-bold tabular-nums">{ev.seatsAvailable}</td>
                    <td className="p-4">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min="1"
                          placeholder="+50"
                          value={seatInputs[ev.id] || ""}
                          onChange={(e) =>
                            setSeatInputs((prev) => ({ ...prev, [ev.id]: e.target.value }))
                          }
                          aria-label={`Add seats for ${ev.name}`}
                          className="w-20 rounded-lg border-2 border-ink-950 bg-paper-50 px-2 py-1 text-xs text-ink-950"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddSeats(ev.id)}
                          aria-label={`Confirm add seats for ${ev.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-ink-950 bg-acid-400 text-ink-950"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(ev)}
                          className="rounded-full border-2 border-ink-950 bg-paper-100 px-3 py-1 text-xs font-bold text-ink-950"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(ev.id)}
                          aria-label={`Delete ${ev.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-ink-950 bg-signal-600 text-paper-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <AdminCouponsSection token={token} />
      </main>
    </div>
  );
}
