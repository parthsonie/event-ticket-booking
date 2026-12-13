const TOTAL_SEGMENTS = 10;

/**
 * 10-block segmented seat availability meter for Collectible Tickets.
 * Supports `default`, `stadium` (stepped blocks), and `capacity` (thin ticked bar) variants.
 */
export function SeatMeter({ seatsAvailable, variant = "default" }) {
  const filledBlocks = Math.min(TOTAL_SEGMENTS, Math.max(0, Math.ceil(seatsAvailable / 10)));

  let barColor = "bg-acid-400";
  if (seatsAvailable === 0 || seatsAvailable <= 5) {
    barColor = "bg-signal-600";
  } else if (seatsAvailable <= 20) {
    barColor = "bg-sun-400";
  }

  return (
    <div className="space-y-1.5" data-meter-variant={variant}>
      <div className="flex items-end gap-1" aria-hidden="true">
        {Array.from({ length: TOTAL_SEGMENTS }).map((_, index) => {
          const heightStyle =
            variant === "stadium"
              ? { height: `${6 + index}px` }
              : variant === "capacity"
                ? { height: "5px" }
                : { height: "8px" };

          return (
            <span
              key={index}
              style={heightStyle}
              className={`flex-1 rounded-sm border border-ink-950 ${
                index < filledBlocks ? barColor : "bg-paper-100"
              }`}
            />
          );
        })}
      </div>
      <p className="font-mono text-xs font-bold text-ink-950 dark:text-paper-100 tabular-nums">
        {seatsAvailable === 0 ? "0 seats left" : `${seatsAvailable} seats left`}
      </p>
    </div>
  );
}
