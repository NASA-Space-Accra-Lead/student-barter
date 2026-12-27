/**
 * Administrator access control.
 *
 * Admins are granted by e-mail allowlist through the `ADMIN_EMAILS`
 * environment variable (comma-separated). Keeping this out of the database
 * means no schema migration is required to run the back office, and an
 * operator can revoke access without touching a profile row.
 */

function readAllowlist(): string[] {
  const raw = process.env.ADMIN_EMAILS ?? "";
  return raw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export const ADMIN_EMAILS: string[] = readAllowlist();

/** True when the given session profile is on the administrator allowlist. */
export function isAdminUser(u: { email?: string | null } | null | undefined): boolean {
  if (!u?.email) return false;
  const email = u.email.toLowerCase();
  return ADMIN_EMAILS.includes(email);
}
