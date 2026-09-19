const defaultReturnPath = "/dashboard";

/** Returns a local application path or the protected dashboard path. */
export function getSafeReturnPath(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return defaultReturnPath;
  }

  try {
    const url = new URL(value, "https://local.invalid");
    return url.origin === "https://local.invalid"
      ? `${url.pathname}${url.search}`
      : defaultReturnPath;
  } catch {
    return defaultReturnPath;
  }
}

export { defaultReturnPath };
