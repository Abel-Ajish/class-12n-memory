import "server-only";

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const RESET_INTENT_COOKIE = "class-memory-reset-intent";
export const RECOVERY_REQUEST_COOKIE = "class-memory-recovery-request";
export const RESET_INTENT_TTL_SECONDS = 10 * 60;
export const RECOVERY_REQUEST_TTL_SECONDS = 60 * 60;

type ResetIntent = {
  sub: string;
  sessionId: string;
  exp: number;
};
type RecoveryRequest = {
  nonce: string;
  exp: number;
};

function getSecret(): string | null {
  const secret = process.env.AUTH_RESET_INTENT_SECRET;
  return secret && Buffer.byteLength(secret, "utf8") >= 32 ? secret : null;
}

function signPayload(payload: object): string | null {
  const secret = getSecret();
  if (!secret) return null;
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = createHmac("sha256", secret).update(encoded).digest("base64url");
  return encoded + "." + signature;
}

function verifyPayload<T>(raw: string | undefined): T | null {
  const secret = getSecret();
  if (!secret || !raw) return null;

  const parts = raw.split(".");
  if (parts.length !== 2) return null;
  const [encoded, suppliedSignature] = parts;

  let supplied: Buffer;
  try {
    supplied = Buffer.from(suppliedSignature, "base64url");
  } catch {
    return null;
  }

  const expected = createHmac("sha256", secret).update(encoded).digest();
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;

  try {
    return JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

export function createRecoveryRequestState(): { nonce: string; cookieValue: string } | null {
  const nonce = randomBytes(32).toString("hex");
  const cookieValue = signPayload({
    nonce,
    exp: Math.floor(Date.now() / 1000) + RECOVERY_REQUEST_TTL_SECONDS,
  } satisfies RecoveryRequest);
  if (!cookieValue) return null;
  return { nonce, cookieValue };
}

export async function hasValidRecoveryRequest(nonce: string): Promise<boolean> {
  if (!/^[a-f0-9]{64}$/.test(nonce)) return false;
  const raw = (await cookies()).get(RECOVERY_REQUEST_COOKIE)?.value;
  const payload = verifyPayload<RecoveryRequest>(raw);
  const now = Math.floor(Date.now() / 1000);
  return !!(
    payload &&
    payload.nonce === nonce &&
    typeof payload.exp === "number" &&
    payload.exp > now &&
    payload.exp <= now + RECOVERY_REQUEST_TTL_SECONDS + 30
  );
}

export function createResetIntent(userId: string, sessionId: string): string | null {
  if (!userId || !sessionId) return null;
  return signPayload({
    sub: userId,
    sessionId,
    exp: Math.floor(Date.now() / 1000) + RESET_INTENT_TTL_SECONDS,
  } satisfies ResetIntent);
}

export async function hasValidResetIntent(userId: string, sessionId: string): Promise<boolean> {
  if (!userId || !sessionId) return false;
  const raw = (await cookies()).get(RESET_INTENT_COOKIE)?.value;
  const payload = verifyPayload<ResetIntent>(raw);
  const now = Math.floor(Date.now() / 1000);
  return !!(
    payload &&
    payload.sub === userId &&
    payload.sessionId === sessionId &&
    typeof payload.exp === "number" &&
    payload.exp > now &&
    payload.exp <= now + RESET_INTENT_TTL_SECONDS + 30
  );
}

/**
 * Supabase marks password-recovery sessions in the verified JWT's amr claim.
 * A valid recovery-request cookie alone must not let an ordinary sign-in
 * callback mint a password-reset intent.
 */
export function hasPasswordRecoveryMethod(claims: Record<string, unknown> | null): boolean {
  const methods = claims?.amr;
  return Array.isArray(methods) && methods.some((entry) =>
    !!entry &&
    typeof entry === "object" &&
    (entry as { method?: unknown }).method === "recovery"
  );
}
