/** Accepts "45" (minutes), "1.5" (hours), "1h 30m", "2h" or "90m". Returns minutes, or null. */
export function parseDuration(input: string): number | null {
  const text = input.trim().toLowerCase().replace(",", ".");
  let minutes: number;

  if (/^\d+$/.test(text)) {
    minutes = Number(text);
  } else if (/^\d*\.\d+$/.test(text)) {
    minutes = Math.round(Number(text) * 60);
  } else {
    const match = text.match(/^(?:(\d+(?:\.\d+)?)\s*h)?\s*(?:(\d+)\s*m(?:in)?)?$/);
    if (!match || (!match[1] && !match[2])) return null;
    minutes = Math.round(Number(match[1] ?? 0) * 60) + Number(match[2] ?? 0);
  }

  return minutes >= 1 && minutes <= 1440 ? minutes : null;
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest}m`;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}
