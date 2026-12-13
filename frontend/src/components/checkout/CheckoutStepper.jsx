const STEPS = ["Cart", "Details", "Bill", "Payment", "Confirmation"];

/**
 * 5-step checkout progress ribbon styled with --grad-ribbon and tangerine active pill.
 */
export function CheckoutStepper({ currentStep }) {
  const progressPercent = Math.round(((currentStep + 1) / STEPS.length) * 100);

  return (
    <div className="space-y-3" aria-label="Checkout progress">
      <div className="h-2 w-full overflow-hidden rounded-full border-2 border-ink-950 bg-paper-100">
        <div
          className="h-full transition-all duration-300"
          style={{ width: `${progressPercent}%`, backgroundImage: "var(--grad-ribbon)" }}
        />
      </div>

      <ol className="grid grid-cols-5 gap-1.5 text-center">
        {STEPS.map((label, index) => {
          const isCurrent = index === currentStep;
          const isDone = index < currentStep;
          return (
            <li
              key={label}
              aria-current={isCurrent ? "step" : undefined}
              className={`rounded-full border-2 border-ink-950 px-2 py-1 font-mono text-[11px] font-extrabold uppercase truncate ${
                isCurrent
                  ? "bg-tangerine-500 text-ink-950"
                  : isDone
                    ? "bg-acid-400 text-ink-950"
                    : "bg-paper-100 text-ink-600"
              }`}
            >
              {index + 1}. {label}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
