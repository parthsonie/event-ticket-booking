const TOTAL_SEGMENTS = 10;

/**
 * 10-block segmented seat availability meter for Collectible Tickets.
 * Props: `seatsAvailable` (number).
 */
export function SeatMeter({ seatsAvailable }) {
  const filledBlocks = Math.min(TOTAL_SEGMENTS, Math.max(0, Math.ceil(seatsAvailable / 10)));

  let barColor = "bg-acid-400";
  if (seatsAvailable === 0 || seatsAvailable <= 5) {
    barColor = "bg-signal-600";
  } else if (seatsAvailable <= 20) {
    barColor = "bg-sun-400";
  }

  return (
    <div className="space-y-1.5">
      <div className="flex gap-1" aria-hidden="true">
        {Array.from({ length: TOTAL_SEGMENTS }).map((_, index) => (
          <span
            key={index}
            className={`h-2 flex-1 rounded-sm border border-ink-950 ${
              index < filledBlocks ? barColor : "bg-paper-100"
            }`}
          />
        ))}
      </div>
      <p className="font-mono text-xs font-bold text-ink-950 dark:text-paper-100 tabular-nums">
        {seatsAvailable === 0 ? "0 seats left" : `${seatsAvailable} seats left`}
      </p>
    </div>
  );
}
