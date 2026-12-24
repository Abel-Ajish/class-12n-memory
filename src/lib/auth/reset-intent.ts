import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const RESET_INTENT_COOKIE = "class-memory-reset-intent";
export const RESET_INTENT_TTL_SECONDS = 10 * 60;

type ResetIntent = {
  sub: string;
  sessionId: string;
  exp: number;
};

function getSecret(): string | null {
  const secret = process.env.AUTH_RESET_INTENT_SECRET;
  return secret && Buffer.byteLength(secret, "utf8") >= 32 ? secret : null;
}

export function createResetIntent(userId: string, sessionId: string): string | null {
  const secret = getSecret();
  if (!secret || !userId || !sessionId) return null;

  const payload: ResetIntent = {
    sub: userId,
    sessionId,
    exp: Math.floor(Date.now() / 1000) + RESET_INTENT_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = createHmac("sha256", secret).update(encoded).digest("base64url");
  return encoded + "." + signature;
}

export async function hasValidResetIntent(userId: string, sessionId: string): Promise<boolean> {
  const secret = getSecret();
  if (!secret || !userId || !sessionId) return false;

  const raw = (await cookies()).get(RESET_INTENT_COOKIE)?.value;
  if (!raw) return false;

  const parts = raw.split(".");
  if (parts.length !== 2) return false;

  const [encoded, suppliedSignature] = parts;
  let supplied: Buffer;
  try {
    supplied = Buffer.from(suppliedSignature, "base64url");
  } catch {
    return false;
  }

  const expected = createHmac("sha256", secret).update(encoded).digest();
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return false;

  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as Partial<ResetIntent>;
    return (
      payload.sub === userId &&
      payload.sessionId === sessionId &&
      typeof payload.exp === "number" &&
      payload.exp > Math.floor(Date.now() / 1000) &&
      payload.exp <= Math.floor(Date.now() / 1000) + RESET_INTENT_TTL_SECONDS + 30
    );
  } catch {
    return false;
  }
}
