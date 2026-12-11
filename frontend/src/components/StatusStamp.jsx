/**
 * Rotated rubber-stamp label for SOLD OUT, STARTED, or VOID states.
 * Props: `label` ("SOLD OUT" | "STARTED" | "VOID"), `tone` ("danger" | "muted").
 */
export function StatusStamp({ label, tone = "danger" }) {
  const toneClasses =
    tone === "danger"
      ? "border-signal-600 text-signal-600"
      : "border-ink-600 text-ink-600 dark:border-paper-300 dark:text-paper-300";

  return (
    <span
      className={`inline-block rotate-3 rounded-lg border-2 px-2.5 py-0.5 font-mono text-xs font-extrabold uppercase tracking-widest ${toneClasses}`}
    >
      {label}
    </span>
  );
}
