/** Only allow internal, single-slash paths — blocks open redirects. */
export function safeRedirectPath(
  value: string | null | undefined,
  fallback = '/beranda',
): string {
  if (!value) return fallback;
  if (!value.startsWith('/')) return fallback;
  if (value.startsWith('//')) return fallback;
  if (value.startsWith('/\\')) return fallback;
  return value;
}
