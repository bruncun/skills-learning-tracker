/** Accepts "45" (minutes), "1.5" (hours), "1h 30m", "1h30", "1:30", "2 hours" or "90 min". Returns minutes, or null. */
export function parseDuration(input: string): number | null {
  const text = input.trim().toLowerCase().replace(",", ".").replace(/^(\d+):([0-5]\d)$/, "$1h $2m").replace(/h((?:ou)?rs?)?\s*(\d+)$/, "h $2m");
  let minutes: number;

  if (/^\d+$/.test(text)) {
    minutes = Number(text);
  } else if (/^\d*\.\d+$/.test(text)) {
    minutes = Math.round(Number(text) * 60);
  } else {
    const match = text.match(/^(?:(\d+(?:\.\d+)?)\s*h(?:(?:ou)?rs?)?)?\s*(?:(\d+)\s*m(?:in(?:ute)?s?)?)?$/);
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
