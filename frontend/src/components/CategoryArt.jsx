/**
 * Decorative inline SVG motifs for each ticket category.
 * Every motif is `aria-hidden="true"`, low-opacity, and respects `prefers-reduced-motion`.
 */
function ConcertArt() {
  const barHeights = [14, 24, 18, 28, 12];

  return (
    <div
      data-motif="concert"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Split-toned stage light wash: cool cobalt -> warm bubblegum */}
      <div
        className="absolute -right-10 -top-10 h-44 w-44 rounded-full opacity-15 blur-2xl"
        style={{
          background:
            "radial-gradient(circle, var(--card-secondary) 0%, var(--card-accent) 60%, transparent 100%)",
        }}
      />

      {/* Halftone dots + flowing dance ribbon */}
      <svg
        className="absolute inset-0 h-full w-full opacity-20"
        viewBox="0 0 400 220"
        preserveAspectRatio="none"
      >
        <defs>
          <pattern id="concert-dots" width="14" height="14" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.2" fill="var(--card-accent)" />
          </pattern>
        </defs>
        <rect width="400" height="220" fill="url(#concert-dots)" opacity="0.35" />
        <path
          d="M -10 185 C 80 140, 160 215, 255 165 C 315 135, 360 175, 415 145"
          fill="none"
          stroke="var(--card-secondary)"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>

      {/* Equaliser bars that gently lift on card hover (static if reduced motion) */}
      <div className="absolute bottom-3 right-4 flex items-end gap-1 opacity-30">
        {barHeights.map((height, idx) => (
          <span
            key={idx}
            style={{ height: `${height}px`, backgroundColor: "var(--card-accent)" }}
            className="w-1.5 rounded-t-sm transition-transform duration-300 origin-bottom group-hover:scale-y-125 motion-reduce:transition-none motion-reduce:transform-none"
          />
        ))}
      </div>
    </div>
  );
}

const ART_BY_CATEGORY = {
  concert: ConcertArt,
};

/**
 * Renders the decorative motif for the given category key, or null if none yet.
 */
export function CategoryArt({ categoryKey }) {
  const ArtComponent = ART_BY_CATEGORY[categoryKey];
  return ArtComponent ? <ArtComponent /> : null;
}
