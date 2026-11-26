/**
 * CORS Origins & Configuration for Thabat API Endpoints
 * Supports Capacitor native mobile shells (Android / iOS) and local development.
 * Never uses wildcard "*".
 */

export const STATIC_ALLOWED_ORIGINS = new Set([
  'https://localhost',
  'http://localhost',
  'capacitor://localhost',
  'ionic://localhost',
]);

/**
 * Checks if the request origin matches allowed Capacitor mobile shells,
 * the server's own host, or origins specified via ALLOWED_ORIGINS env.
 */
export function isAllowedOrigin(
  origin: string | undefined,
  host?: string,
  envAllowedOrigins?: string
): boolean {
  if (!origin) return false;

  if (STATIC_ALLOWED_ORIGINS.has(origin)) {
    return true;
  }

  // Allow server's own origin
  if (host) {
    if (origin === `http://${host}` || origin === `https://${host}`) {
      return true;
    }
  }

  // Environment-configured allowed origins (comma-separated, never "*")
  const envOrigins = (envAllowedOrigins || '')
    .split(',')
    .map((o) => o.trim())
    .filter((o) => o.length > 0 && o !== '*');

  return envOrigins.includes(origin);
}
