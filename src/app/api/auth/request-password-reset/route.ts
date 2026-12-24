import { NextRequest, NextResponse } from "next/server";
import { ADMIN_EMAIL } from "@/lib/admin";
import {
  createRecoveryRequestState,
  RECOVERY_REQUEST_COOKIE,
  RESET_INTENT_TTL_SECONDS,
} from "@/lib/auth/reset-intent";
import { readBoundedJson } from "@/lib/http/read-bounded-json";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
const MAX_BODY_BYTES = 4096;

export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Origin rejected." }, { status: 403 });
  }

  const contentType = request.headers.get("content-type") ?? "";
  const mediaType = contentType.split(";", 1)[0].trim().toLowerCase();
  if (mediaType !== "application/json") {
    return NextResponse.json({ error: "Content-Type must be application/json." }, { status: 415 });
  }

  const parsed = await readBoundedJson(request, MAX_BODY_BYTES);
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.status === 413 ? "Request is too large." : "Invalid request." },
      { status: parsed.status },
    );
  }

  if (!parsed.value || typeof parsed.value !== "object" || Array.isArray(parsed.value)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const body = parsed.value as { email?: unknown; captchaToken?: unknown };
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const token = typeof body.captchaToken === "string" ? body.captchaToken : "";

  if (!ADMIN_EMAIL || email !== ADMIN_EMAIL) {
    return NextResponse.json({ error: "This account is not authorised." }, { status: 403 });
  }
  if (!token || token.length > 2048) {
    return NextResponse.json({ error: "Complete the security check and try again." }, { status: 400 });
  }

  // Supabase Auth performs the authoritative CAPTCHA verification. Do not
  // pre-consume the one-time Turnstile token with Siteverify and then pass the
  // same token to Auth a second time.
  const recoveryState = createRecoveryRequestState();
  if (!recoveryState) {
    return NextResponse.json({ error: "Password recovery is not configured." }, { status: 503 });
  }

  const redirectTo = new URL("/auth/confirm", request.nextUrl.origin);
  redirectTo.searchParams.set("next", "/reset-password");
  redirectTo.searchParams.set("state", recoveryState.nonce);

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(ADMIN_EMAIL, {
    redirectTo: redirectTo.toString(),
    captchaToken: token,
  });

  if (error) {
    return NextResponse.json(
      { error: "Unable to send the password reset email. Please try again." },
      { status: 400 },
    );
  }

  const response = NextResponse.json(
    { ok: true, message: "Password reset email requested. Open its link in this same browser." },
    { headers: { "Cache-Control": "no-store" } },
  );
  response.cookies.set(RECOVERY_REQUEST_COOKIE, recoveryState.cookieValue, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/auth/confirm",
    maxAge: RESET_INTENT_TTL_SECONDS,
  });
  return response;
}
