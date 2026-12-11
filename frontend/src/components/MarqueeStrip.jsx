/**
 * Slowly scrolling ink-and-paper marquee strip between hero and ticket grid.
 */
export function MarqueeStrip() {
  const text =
    "TONIGHT • THIS WEEKEND • CONCERTS • CONFERENCES • SPORTS • THEATRE • LIMITED SEATS • ";

  return (
    <div
      className="overflow-hidden border-y-2 border-ink-950 bg-ink-950 py-2.5 text-paper-50"
      aria-hidden="true"
    >
      <div className="flex w-max animate-marquee motion-reduce:animate-none whitespace-nowrap font-mono text-xs font-bold uppercase tracking-[0.2em]">
        <span className="pr-4">{text.repeat(3)}</span>
        <span className="pr-4">{text.repeat(3)}</span>
      </div>
    </div>
  );
}
