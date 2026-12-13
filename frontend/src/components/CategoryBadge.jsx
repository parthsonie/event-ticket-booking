import { Drama, Mic, Music, Ticket, Trophy } from "lucide-react";
import { getCategoryTheme } from "../lib/categoryThemes.js";

const ICONS = { Music, Mic, Trophy, Drama, Ticket };

/**
 * Displays a themed sticker badge for an event's category with a matching icon.
 * Props: `category` (string).
 */
export function CategoryBadge({ category }) {
  const theme = getCategoryTheme(category);
  const Icon = ICONS[theme.iconName] || Ticket;

  return (
    <span
      className={`inline-flex items-center gap-1.5 border-2 border-ink-950 px-3 py-1 text-xs font-bold uppercase tracking-wider ${theme.badgeClass}`}
    >
      <Icon className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
      <span>{category}</span>
    </span>
  );
}
