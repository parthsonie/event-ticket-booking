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

function TheatreArt() {
  return (
    <div
      data-motif="theatre"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Classic gold inner border */}
      <div className="absolute inset-2 rounded-2xl border border-sun-400/50" />

      {/* Soft stage spotlight */}
      <div
        className="absolute -right-8 top-6 h-40 w-40 rounded-full opacity-20 blur-xl"
        style={{
          background: "radial-gradient(circle, var(--card-highlight) 0%, transparent 70%)",
        }}
      />

      {/* Scalloped velvet curtain valance along top edge (parts slightly on hover) */}
      <svg
        className="absolute left-0 top-0 h-6 w-full opacity-20 transition-transform duration-300 group-hover:scale-x-105 motion-reduce:transition-none motion-reduce:transform-none"
        viewBox="0 0 400 24"
        preserveAspectRatio="none"
      >
        <path
          d="M0 0 H400 V10 Q375 24 350 10 Q325 24 300 10 Q275 24 250 10 Q225 24 200 10 Q175 24 150 10 Q125 24 100 10 Q75 24 50 10 Q25 24 0 10 Z"
          fill="var(--card-secondary)"
        />
      </svg>
    </div>
  );
}

function SportsArt() {
  return (
    <div
      data-motif="sports"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Diagonal stadium turf / floodlight stripes */}
      <svg className="absolute inset-0 h-full w-full opacity-15" viewBox="0 0 400 220" preserveAspectRatio="none">
        <defs>
          <pattern
            id="sports-stripes"
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(35)"
          >
            <rect width="10" height="24" fill="var(--card-accent)" />
          </pattern>
        </defs>
        <rect width="400" height="220" fill="url(#sports-stripes)" opacity="0.45" />
        {/* Kinetic speed lines */}
        <line x1="250" y1="190" x2="385" y2="190" stroke="var(--card-secondary)" strokeWidth="4" strokeLinecap="round" />
        <line x1="285" y1="202" x2="385" y2="202" stroke="var(--card-accent)" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function ConferenceArt() {
  return (
    <div
      data-motif="conference"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Punched lanyard slot at top-center */}
      <div className="mx-auto mt-2.5 h-2.5 w-14 rounded-full border-2 border-ink-950/50 dark:border-paper-300/40 bg-paper-100 dark:bg-ink-950" />

      {/* Subtle dot-matrix grid & agenda rule lines */}
      <svg className="absolute inset-0 h-full w-full opacity-20" viewBox="0 0 400 220" preserveAspectRatio="none">
        <defs>
          <pattern id="conf-grid" width="18" height="18" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1" fill="var(--card-secondary)" />
          </pattern>
        </defs>
        <rect width="400" height="220" fill="url(#conf-grid)" opacity="0.45" />
        <line x1="24" y1="176" x2="376" y2="176" stroke="var(--card-accent)" strokeWidth="1.5" />
      </svg>
    </div>
  );
}

function OtherArt() {
  return (
    <div
      data-motif="other"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div
        className="absolute -right-8 -bottom-8 h-32 w-32 rounded-full opacity-15"
        style={{ backgroundColor: "var(--card-accent)" }}
      />
    </div>
  );
}

const ART_BY_CATEGORY = {
  concert: ConcertArt,
  theatre: TheatreArt,
  sports: SportsArt,
  conference: ConferenceArt,
  other: OtherArt,
};

/**
 * Renders the decorative motif for the given category key, or null if none yet.
 */
export function CategoryArt({ categoryKey }) {
  const ArtComponent = ART_BY_CATEGORY[categoryKey];
  return ArtComponent ? <ArtComponent /> : null;
}
