/**
 * Merge class names, filtering out falsy values.
 */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

/**
 * Format a numeric score (0-100) as a percentage string like "85.2%".
 */
export function formatScore(score: number): string {
  return `${score.toFixed(1)}%`;
}

/**
 * Truncate a string to the given max length, appending ellipsis if truncated.
 */
export function truncate(str: string, max: number): string {
  if (str.length <= max) return str;
  return str.slice(0, max - 1) + '\u2026';
}
