/**
 * Formats integer paise (e.g. 150000) into Indian Rupees (e.g. "₹1,500").
 */
export function formatPaiseToRupees(paise) {
  const rupees = (paise || 0) / 100;
  const hasDecimals = paise % 100 !== 0;

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  }).format(rupees);
}

/**
 * Formats an ISO UTC timestamp into the user's local date and time.
 */
export function formatEventDate(isoString) {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

/**
 * Returns a short countdown string like "in 3 days" or "started".
 */
export function formatCountdown(isoString) {
  const diffMs = new Date(isoString).getTime() - Date.now();
  if (diffMs <= 0) return "Started";

  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  if (hours < 24) {
    return hours <= 1 ? "in < 1 hr" : `in ${hours} hrs`;
  }

  const days = Math.ceil(hours / 24);
  return days === 1 ? "in 1 day" : `in ${days} days`;
}
