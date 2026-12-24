import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

const devEval = process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";

function getSupabaseOrigin() {
  try {
    const configured = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!configured) return "";
    const url = new URL(configured);
    if (url.protocol !== "https:" || !url.hostname.endsWith(".supabase.co")) return "";
    return url.origin;
  } catch {
    return "";
  }
}

function createCsp(nonce: string) {
  const supabaseOrigin = getSupabaseOrigin();
  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "script-src 'self' 'nonce-" + nonce + "' 'strict-dynamic' https://challenges.cloudflare.com" + devEval,
    "connect-src 'self' " + supabaseOrigin + " https://challenges.cloudflare.com",
    "frame-src https://challenges.cloudflare.com",
    "upgrade-insecure-requests",
  ].join("; ");
}

export async function proxy(request: NextRequest) {
  const nonce = randomBytes(18).toString("base64");
  const csp = createCsp(nonce);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const requestWithSecurityHeaders = new NextRequest(request, { headers: requestHeaders });
  let response: NextResponse;

  // Route returned Supabase PKCE codes through the server callback so they
  // are exchanged into secure HTTP-only cookies.
  if (request.nextUrl.searchParams.has("code") && request.nextUrl.pathname !== "/auth/confirm") {
    const callbackUrl = request.nextUrl.clone();
    callbackUrl.pathname = "/auth/confirm";
    response = NextResponse.rewrite(callbackUrl, { request: { headers: requestHeaders } });
  } else {
    response = await updateSession(requestWithSecurityHeaders);
  }

  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
