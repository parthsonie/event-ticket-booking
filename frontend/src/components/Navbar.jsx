import { Link } from "react-router-dom";
import { LogOut, Moon, ShoppingBag, Sun, Ticket } from "lucide-react";

/**
 * Top navigation bar for Encore with role-based links, Cart badge, and Playbill/After Hours theme toggle.
 */
export function Navbar({ user, onLogout, theme, onToggleTheme, cartCount = 0, onOpenCart }) {
  return (
    <header className="sticky top-0 z-40 border-b-2 border-ink-950 bg-paper-50/95 dark:bg-ink-950/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1240px] items-center justify-between px-4 sm:px-6 py-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight text-ink-950 dark:text-paper-50"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-ink-950 bg-tangerine-500 text-ink-950 shadow-[2px_2px_0_0_#100E1B]">
            <Ticket className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>Encore</span>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-4" aria-label="Main navigation">
          {user && (
            <>
              <Link
                to="/"
                className="rounded-full px-3 py-2 text-sm font-bold text-ink-950 dark:text-paper-50 hover:bg-paper-100 dark:hover:bg-ink-800"
              >
                Events
              </Link>
              <Link
                to="/bookings"
                className="rounded-full px-3 py-2 text-sm font-bold text-ink-950 dark:text-paper-50 hover:bg-paper-100 dark:hover:bg-ink-800"
              >
                My Bookings
              </Link>
              {user.role === "ADMIN" && (
                <Link
                  to="/admin"
                  className="rounded-full border-2 border-ink-950 bg-lilac-300 px-3 py-1.5 text-sm font-extrabold text-ink-950"
                >
                  Admin
                </Link>
              )}
            </>
          )}

          {user && (
            <button
              type="button"
              onClick={onOpenCart}
              aria-label="Open cart"
              className="relative inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-2 border-ink-950 bg-sun-400 px-3 py-1.5 text-xs font-extrabold uppercase text-ink-950 shadow-[2px_2px_0_0_#100E1B] hover:brightness-105"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span className="font-mono tabular-nums">{cartCount}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === "dark" ? "Switch to Playbill light theme" : "Switch to After Hours dark theme"}
            className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-ink-950 bg-paper-100 dark:bg-ink-800 text-ink-950 dark:text-paper-50"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {user && (
            <button
              type="button"
              onClick={onLogout}
              aria-label="Log out"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-2 border-ink-950 bg-paper-100 px-3 py-1.5 text-xs font-extrabold uppercase text-ink-950 hover:bg-paper-300"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
