/**
 * The single administrator's email. Read from the environment so it is not
 * hard-coded in source. Fail-closed: when unset, no account matches and the
 * admin area stays locked. The login form needs the expected address
 * client-side, hence the NEXT_PUBLIC_ prefix (no secret value lives here —
 * authorization itself comes from Supabase Auth + the admin_users allowlist).
 */
export const ADMIN_EMAIL = (process.env.NEXT_PUBLIC_ADMIN_EMAIL ?? "").trim().toLowerCase();
