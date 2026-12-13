/**
 * Data-driven theme map for Collectible Ticket cards.
 * Maps each event category (`concert`, `theatre`, `sports`, `conference`, `other`)
 * to existing Neon Playbill design tokens and CSS custom properties.
 */
export const CATEGORY_THEMES = {
  concert: {
    key: "concert",
    accent: "#2340FF", // cobalt-600
    secondary: "#FF7CCB", // bubblegum-400
    highlight: "#FFC93C", // sun-400
    badgeClass: "bg-cobalt-600 text-paper-50 rounded-full -rotate-1",
    stubLabel: "ADMIT ONE • GA",
    stubBgClass: "bg-cobalt-600/10 dark:bg-cobalt-600/20",
    hoverClass: "hover:-translate-y-1",
    titleClass: "font-display text-2xl font-extrabold leading-tight tracking-tight",
    metaPrefix: "",
    edge: "scalloped",
    iconName: "Music",
  },
  theatre: {
    key: "theatre",
    accent: "#FF7CCB", // bubblegum-400
    secondary: "#E5173F", // signal-600
    highlight: "#FFC93C", // sun-400
    badgeClass: "bg-bubblegum-400 text-ink-950 rounded-lg rotate-1",
    stubLabel: "ADMIT ONE",
    stubBgClass: "bg-bubblegum-400/15 dark:bg-signal-600/20",
    hoverClass: "hover:-translate-y-1",
    titleClass: "font-serif italic text-3xl font-normal leading-tight tracking-normal",
    metaPrefix: "ROW • ORCHESTRA · ",
    edge: "double-gold",
    iconName: "Drama",
  },
  sports: {
    key: "sports",
    accent: "#FFC93C", // sun-400
    secondary: "#C8F227", // acid-400
    highlight: "#100E1B", // ink-950
    badgeClass: "bg-sun-400 text-ink-950 rounded-md -rotate-2",
    stubLabel: "MATCH DAY PASS",
    stubBgClass: "bg-sun-400/20 dark:bg-sun-400/15",
    hoverClass: "hover:-translate-y-1.5",
    titleClass: "font-display text-2xl font-extrabold uppercase leading-tight tracking-tight",
    metaPrefix: "",
    scoreboardCountdown: true,
    meterVariant: "stadium",
    edge: "chamfer",
    iconName: "Trophy",
  },
  conference: {
    key: "conference",
    accent: "#BBA8FF", // lilac-300
    secondary: "#2340FF", // cobalt-600
    highlight: "#FBF6EA", // paper-50
    badgeClass: "bg-lilac-300 text-ink-950 rounded-xl rotate-0",
    stubLabel: "SPEAKER • PASS",
    stubBgClass: "bg-lilac-300/20 dark:bg-lilac-300/15",
    hoverClass: "hover:rotate-[0.5deg] hover:-translate-y-1",
    titleClass: "font-display text-2xl font-extrabold leading-tight tracking-tight",
    metaPrefix: "KEYNOTE • TRACK · ",
    meterVariant: "capacity",
    showQrStub: true,
    edge: "squared",
    iconName: "Mic",
  },
  other: {
    key: "other",
    accent: "#C8F227", // acid-400
    secondary: "#E2D3AE", // paper-300
    highlight: "#100E1B", // ink-950
    badgeClass: "bg-acid-400 text-ink-950 rounded-full -rotate-1",
    stubLabel: "ADMIT ONE",
    stubBgClass: "bg-paper-100/70 dark:bg-ink-950/40",
    hoverClass: "hover:-translate-y-1",
    edge: "classic",
    iconName: "Ticket",
  },
};

/**
 * Returns the theme object for a category string (case-insensitive),
 * falling back to `other` for unknown or missing values.
 */
export function getCategoryTheme(category) {
  const key = String(category || "").trim().toLowerCase();
  return CATEGORY_THEMES[key] || CATEGORY_THEMES.other;
}
