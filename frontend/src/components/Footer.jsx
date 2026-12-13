import { Link } from "react-router-dom";
import { Ticket } from "lucide-react";

/**
 * Neon Playbill footer shown to logged-in users and admins.
 * Displays the cool-to-warm ribbon, Encore wordmark, quick navigation, and role-gated Admin link.
 */
export function Footer({ user }) {
  return (
    <footer className="mt-16 border-t-2 border-ink-950 bg-ink-950 text-paper-50">
      {/* Cool-to-warm Playbill ribbon */}
      <div className="h-1.5 w-full" style={{ backgroundImage: "var(--grad-ribbon)" }} aria-hidden="true" />

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-10">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="space-y-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight text-paper-50"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-paper-50/40 bg-tangerine-500 text-ink-950">
                <Ticket className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>Encore</span>
            </Link>
            <p className="max-w-sm text-sm text-paper-100/75">
              Collectible tickets for live concerts, tech conferences, sports, and theatre—zero hidden fees.
            </p>
          </div>

          <nav className="flex flex-wrap items-center gap-3" aria-label="Footer navigation">
            <Link
              to="/"
              className="rounded-full border-2 border-paper-50/30 px-4 py-2 text-sm font-bold text-paper-50 hover:border-tangerine-500 hover:text-tangerine-500 transition-colors"
            >
              Events
            </Link>
            <Link
              to="/bookings"
              className="rounded-full border-2 border-paper-50/30 px-4 py-2 text-sm font-bold text-paper-50 hover:border-tangerine-500 hover:text-tangerine-500 transition-colors"
            >
              My Bookings
            </Link>
            {user?.role === "ADMIN" && (
              <Link
                to="/admin"
                className="rounded-full border-2 border-ink-950 bg-lilac-300 px-4 py-2 text-sm font-extrabold text-ink-950"
              >
                Admin
              </Link>
            )}
          </nav>
        </div>

        <div className="mt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t border-paper-50/15 pt-6">
          <p className="font-mono text-xs text-paper-300/80">
            Signed in as <span className="font-bold text-paper-50">{user?.name || user?.email}</span> ·{" "}
            © {new Date().getFullYear()} Encore Box Office
          </p>
          <span className="-rotate-1 rounded-full border-2 border-ink-950 bg-sun-400 px-3 py-1 font-mono text-xs font-extrabold uppercase text-ink-950">
            Playbill Edition · Instant Stubs
          </span>
        </div>
      </div>
    </footer>
  );
}
