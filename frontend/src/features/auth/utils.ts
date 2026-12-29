/**
 * Validates that a redirect target is a safe internal relative path.
 * Blocks protocol-relative URLs (//evil.com), backslash variants (/\evil.com),
 * external origins, and self-redirect loops back to /sign-in.
 */
export function getSafeRedirectPath(
  redirectTo?: string,
  fallback: string = '/'
): string {
  if (!redirectTo) return fallback
  const trimmed = redirectTo.trim()
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('/\\') ||
    /^\/sign-in(?=[/?#]|$)/.test(trimmed)
  ) {
    return fallback
  }
  return trimmed
}
