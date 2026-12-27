// Browsers can refuse storage (private windows, blocked cookies, a full disk). Nothing
// kept there is essential, so a failed read is "nothing saved" and a failed write is skipped.
const open = (kind: "local" | "session") => (kind === "local" ? localStorage : sessionStorage);

export function readStored(kind: "local" | "session", key: string): string | null {
  try {
    return open(kind).getItem(key);
  } catch {
    return null;
  }
}

/** Null removes it. */
export function store(kind: "local" | "session", key: string, value: string | null) {
  try {
    if (value === null) open(kind).removeItem(key);
    else open(kind).setItem(key, value);
  } catch {}
}
