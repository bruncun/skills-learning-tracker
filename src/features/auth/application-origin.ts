type Environment = Readonly<Record<string, string | undefined>>;

function firstHeaderValue(value: string | null): string | null {
  return value?.split(",")[0]?.trim() || null;
}

function validOrigin(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.hostname.includes("*") ? null : url.origin;
  } catch {
    return null;
  }
}

/** Returns the public origin for an auth callback on this deployment. */
export function getApplicationOrigin(
  requestHeaders: Headers,
  environment: Environment = process.env,
): string {
  const host =
    firstHeaderValue(requestHeaders.get("x-forwarded-host")) ??
    firstHeaderValue(requestHeaders.get("host"));
  const protocol = firstHeaderValue(requestHeaders.get("x-forwarded-proto"));
  const forwardedOrigin = validOrigin(host ? `${protocol ?? "https"}://${host}` : null);
  if (forwardedOrigin) return forwardedOrigin;

  const requestOrigin = validOrigin(requestHeaders.get("origin"));
  if (requestOrigin) return requestOrigin;

  const deploymentUrl = environment.VERCEL_URL ?? environment.NEXT_PUBLIC_VERCEL_URL;
  const deploymentOrigin = validOrigin(
    deploymentUrl
      ? deploymentUrl.startsWith("http")
        ? deploymentUrl
        : `https://${deploymentUrl}`
      : null,
  );
  if (deploymentOrigin) return deploymentOrigin;

  return validOrigin(environment.NEXT_PUBLIC_SITE_URL ?? null) ?? "http://localhost:3000";
}
