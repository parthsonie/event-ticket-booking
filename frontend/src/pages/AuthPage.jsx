import { useState } from "react";
import { Eye, EyeOff, Ticket } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

/**
 * Split-screen Neon Playbill Login & Registration page.
 */
export function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(name, email, password);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto grid min-h-[calc(100vh-68px)] max-w-[1240px] grid-cols-1 lg:grid-cols-2 gap-8 px-4 sm:px-6 py-8 items-center">
      {/* Left Aurora Poster */}
      <section
        className="relative overflow-hidden rounded-3xl border-2 border-ink-950 bg-ink-950 p-8 sm:p-12 text-paper-50 shadow-sticker-lg"
        style={{ backgroundImage: "var(--grad-aurora)" }}
      >
        <span className="inline-flex items-center gap-2 rounded-full border-2 border-paper-50/40 bg-ink-950/60 px-3 py-1 font-mono text-xs font-bold uppercase tracking-widest">
          <Ticket className="h-3.5 w-3.5 text-tangerine-500" aria-hidden="true" />
          Live Box Office
        </span>

        <h1 className="mt-6 font-display text-4xl sm:text-6xl font-extrabold leading-[0.95] tracking-tight">
          Collect your next <span className="font-serif italic text-tangerine-500">night</span> out.
        </h1>

        <p className="mt-4 max-w-md text-base text-paper-100/90">
          Concerts, conferences, sports, and theatre—book verified seats in seconds with instant digital ticket stubs.
        </p>

        <div className="mt-8 inline-block -rotate-2 rounded-2xl border-2 border-ink-950 bg-sun-400 px-4 py-2 font-mono text-xs font-extrabold uppercase text-ink-950 shadow-sticker">
          NO HIDDEN FEES • INSTANT STUBS
        </div>
      </section>

      {/* Right Auth Form */}
      <section className="rounded-3xl border-2 border-ink-950 bg-paper-50 dark:bg-ink-800 p-6 sm:p-10 shadow-sticker">
        <div className="flex gap-2 rounded-full border-2 border-ink-950 bg-paper-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
            }}
            className={`min-h-[40px] flex-1 rounded-full font-display text-sm font-extrabold transition-colors ${
              mode === "login" ? "bg-ink-950 text-paper-50" : "text-ink-950"
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError("");
            }}
            className={`min-h-[40px] flex-1 rounded-full font-display text-sm font-extrabold transition-colors ${
              mode === "register" ? "bg-ink-950 text-paper-50" : "text-ink-950"
            }`}
          >
            Register
          </button>
        </div>

        <h2 className="mt-6 font-display text-2xl font-extrabold text-ink-950 dark:text-paper-50">
          {mode === "login" ? "Welcome back" : "Create your pass"}
        </h2>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === "register" && (
            <div>
              <label htmlFor="auth-name" className="block text-sm font-bold text-ink-950 dark:text-paper-100">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Priya Nair"
                className="mt-1.5 w-full min-h-[44px] rounded-2xl border-2 border-ink-950 bg-paper-100 px-4 text-ink-950 focus:outline-none focus:ring-4 focus:ring-cobalt-600/40"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-sm font-bold text-ink-950 dark:text-paper-100">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="priya@example.com"
              className="mt-1.5 w-full min-h-[44px] rounded-2xl border-2 border-ink-950 bg-paper-100 px-4 text-ink-950 focus:outline-none focus:ring-4 focus:ring-cobalt-600/40"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-sm font-bold text-ink-950 dark:text-paper-100">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full min-h-[44px] rounded-2xl border-2 border-ink-950 bg-paper-100 px-4 pr-12 text-ink-950 focus:outline-none focus:ring-4 focus:ring-cobalt-600/40"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full text-ink-600 hover:text-ink-950"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              aria-live="polite"
              className="rounded-xl border-2 border-signal-600 bg-signal-600/10 px-4 py-2 text-sm font-semibold text-signal-600"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] rounded-full border-2 border-ink-950 bg-tangerine-500 px-6 py-3 font-display text-base font-extrabold uppercase tracking-wide text-ink-950 shadow-sticker hover:brightness-105 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-60"
          >
            {submitting
              ? "Please wait..."
              : mode === "login"
                ? "Enter Box Office"
                : "Create Account"}
          </button>
        </form>
      </section>
    </div>
  );
}
