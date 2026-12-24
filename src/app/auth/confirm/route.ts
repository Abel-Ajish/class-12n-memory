import { NextRequest, NextResponse } from "next/server";
import {
  createResetIntent,
  hasValidRecoveryRequest,
  RECOVERY_REQUEST_COOKIE,
  RESET_INTENT_COOKIE,
  RESET_INTENT_TTL_SECONDS,
  hasPasswordRecoveryMethod,
} from "@/lib/auth/reset-intent";
import { ADMIN_EMAIL } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next");
  const safeNext = next === "/reset-password" ? "/reset-password" : "/admin";
  const state = url.searchParams.get("state");

  if (!code) {
    return NextResponse.redirect(new URL("/login?error=verification", url.origin));
  }

  // A reset URL is accepted only when this browser first requested recovery
  // through our same-origin endpoint. A generic sign-in/confirmation code with
  // next=/reset-password cannot mint a password-reset intent.
  if (safeNext === "/reset-password" && (!state || !(await hasValidRecoveryRequest(state)))) {
    return NextResponse.redirect(new URL("/login?error=recovery-required", url.origin));
  }

  const supabase = await createClient();
  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
  if (exchangeError) {
    return NextResponse.redirect(new URL("/login?error=verification", url.origin));
  }

  if (safeNext !== "/reset-password") {
    return NextResponse.redirect(new URL("/admin", url.origin));
  }

  const [{ data: { user }, error: userError }, { data: claimsData, error: claimsError }] = await Promise.all([
    supabase.auth.getUser(),
    supabase.auth.getClaims(),
  ]);
  const claims = (claimsData as { claims?: unknown } | null)?.claims as Record<string, unknown> | null;
  const sessionId = typeof claims?.session_id === "string" ? claims.session_id : "";

  if (
    userError ||
    claimsError ||
    !user ||
    claims?.sub !== user.id ||
    !hasPasswordRecoveryMethod(claims) ||
    !ADMIN_EMAIL ||
    user.email?.toLowerCase() !== ADMIN_EMAIL ||
    !sessionId
  ) {
    return NextResponse.redirect(new URL("/login?error=recovery-required", url.origin));
  }

  const { data: admin, error: adminError } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (adminError || !admin) {
    return NextResponse.redirect(new URL("/login?error=recovery-required", url.origin));
  }

  const intent = createResetIntent(user.id, sessionId);
  if (!intent) {
    return NextResponse.redirect(new URL("/login?error=recovery-unavailable", url.origin));
  }

  const response = NextResponse.redirect(new URL("/reset-password", url.origin));
  response.cookies.set(RESET_INTENT_COOKIE, intent, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: RESET_INTENT_TTL_SECONDS,
  });
  response.cookies.set(RECOVERY_REQUEST_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  response.headers.set("Cache-Control", "no-store");
  return response;
}
