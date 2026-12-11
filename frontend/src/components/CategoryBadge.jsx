import { Drama, Mic, Music, Ticket, Trophy } from "lucide-react";

const CATEGORY_STYLES = {
  concert: { bg: "bg-cobalt-600 text-paper-50", Icon: Music },
  conference: { bg: "bg-lilac-300 text-ink-950", Icon: Mic },
  sports: { bg: "bg-sun-400 text-ink-950", Icon: Trophy },
  theatre: { bg: "bg-bubblegum-400 text-ink-950", Icon: Drama },
};

/**
 * Displays a tilted sticker badge for an event's category with a matching icon.
 * Props: `category` (string).
 */
export function CategoryBadge({ category }) {
  const key = (category || "").toLowerCase();
  const style = CATEGORY_STYLES[key] || { bg: "bg-acid-400 text-ink-950", Icon: Ticket };
  const Icon = style.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border-2 border-ink-950 px-3 py-1 text-xs font-bold uppercase tracking-wider -rotate-1 ${style.bg}`}
    >
      <Icon className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
      <span>{category}</span>
    </span>
  );
}
