import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { ADMIN_EMAIL } from "@/lib/admin";
import { hasValidResetIntent, RESET_INTENT_COOKIE } from "@/lib/auth/reset-intent";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 4096;
const EXPECTED_ACTION = "password_reset";

type TurnstileResult = {
  success?: boolean;
  hostname?: string;
  action?: string;
};

export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Origin rejected." }, { status: 403 });
  }

  const contentType = request.headers.get("content-type") ?? "";
  const mediaType = contentType.split(";", 1)[0].trim().toLowerCase();
  if (mediaType !== "application/json") {
    return NextResponse.json({ error: "Content-Type must be application/json." }, { status: 415 });
  }

  const rawContentLength = request.headers.get("content-length");
  if (rawContentLength !== null) {
    if (!/^\d+$/.test(rawContentLength)) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
    if (Number(rawContentLength) > MAX_BODY_BYTES) {
      return NextResponse.json({ error: "Request is too large." }, { status: 413 });
    }
  }

  const reader = request.body?.getReader();
  if (!reader) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => undefined);
        return NextResponse.json({ error: "Request is too large." }, { status: 413 });
      }
      chunks.push(value);
    }
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  } finally {
    reader.releaseLock();
  }

  let body: { password?: unknown; captchaToken?: unknown };
  try {
    const raw = new TextDecoder("utf-8", { fatal: true }).decode(
      Buffer.concat(chunks.map((chunk) => Buffer.from(chunk))),
    );
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
    body = parsed as { password?: unknown; captchaToken?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const password = typeof body.password === "string" ? body.password : "";
  const token = typeof body.captchaToken === "string" ? body.captchaToken : "";
  if (password.length < 12 || password.length > 128) {
    return NextResponse.json({ error: "Use a password between 12 and 128 characters." }, { status: 400 });
  }
  if (!token || token.length > 2048) {
    return NextResponse.json({ error: "Complete the security check and try again." }, { status: 400 });
  }

  const supabase = await createClient();
  const [{ data: { user }, error: userError }, { data: claimsData, error: claimsError }] = await Promise.all([
    supabase.auth.getUser(),
    supabase.auth.getClaims(),
  ]);
  const claims = (claimsData as { claims?: unknown } | null)?.claims as Record<string, unknown> | null;
  const sessionId = typeof claims?.session_id === "string" ? claims.session_id : "";

  if (userError || claimsError || !user || claims?.sub !== user.id || !sessionId) {
    return NextResponse.json({ error: "Your recovery session is missing or expired. Request a new reset link." }, { status: 401 });
  }

  if (!ADMIN_EMAIL || user.email?.toLowerCase() !== ADMIN_EMAIL) {
    return NextResponse.json({ error: "This account is not authorised." }, { status: 403 });
  }

  const { data: admin, error: adminError } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (adminError || !admin) {
    return NextResponse.json({ error: "This account is not authorised." }, { status: 403 });
  }

  if (!(await hasValidResetIntent(user.id, sessionId))) {
    return NextResponse.json({ error: "A valid password-recovery link is required. Request a new reset link." }, { status: 403 });
  }

  const secret = process.env.TURNSTILE_SECRET;
  const allowedHostnames = (process.env.TURNSTILE_HOSTNAMES || "")
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);

  if (!secret || allowedHostnames.length === 0) {
    return NextResponse.json({ error: "Security verification is not configured." }, { status: 503 });
  }

  const form = new FormData();
  form.set("secret", secret);
  form.set("response", token);
  form.set("idempotency_key", randomUUID());

  let verification: TurnstileResult;
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: form,
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      return NextResponse.json({ error: "Security verification is temporarily unavailable. Please try again." }, { status: 503 });
    }
    verification = await response.json() as TurnstileResult;
  } catch {
    return NextResponse.json({ error: "Security verification is temporarily unavailable. Please try again." }, { status: 503 });
  }

  if (
    !verification.success ||
    !verification.hostname ||
    !allowedHostnames.includes(verification.hostname.toLowerCase()) ||
    verification.action !== EXPECTED_ACTION
  ) {
    return NextResponse.json({ error: "Security check failed. Please complete it again." }, { status: 403 });
  }

  const { error: updateError } = await supabase.auth.updateUser({ password });
  if (updateError) {
    return NextResponse.json({ error: "The password could not be updated. Request a new reset link and try again." }, { status: 400 });
  }

  const response = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  response.cookies.set(RESET_INTENT_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
