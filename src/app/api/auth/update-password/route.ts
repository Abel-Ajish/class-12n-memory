import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Origin rejected." }, { status: 403 });
  }

  let body: { password?: unknown; captchaToken?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const password = typeof body.password === "string" ? body.password : "";
  const token = typeof body.captchaToken === "string" ? body.captchaToken : "";
  if (password.length < 8 || password.length > 128) {
    return NextResponse.json({ error: "Use a password between 8 and 128 characters." }, { status: 400 });
  }
  if (!token || token.length > 2048) {
    return NextResponse.json({ error: "Complete the security check and try again." }, { status: 400 });
  }

  const secret = process.env.TURNSTILE_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Security verification is not configured." }, { status: 503 });
  }

  const form = new FormData();
  form.set("secret", secret);
  form.set("response", token);
  form.set("idempotency_key", randomUUID());
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (ip) form.set("remoteip", ip);

  let verification: { success?: boolean; hostname?: string };
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: form,
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error("Verification service unavailable.");
    verification = await response.json();
  } catch {
    return NextResponse.json({ error: "Security verification is temporarily unavailable. Please try again." }, { status: 503 });
  }

  const allowedHostnames = (process.env.TURNSTILE_HOSTNAMES || "class-12n-memory.vercel.app")
    .split(",").map((host) => host.trim().toLowerCase()).filter(Boolean);
  if (!verification.success || !verification.hostname || !allowedHostnames.includes(verification.hostname.toLowerCase())) {
    return NextResponse.json({ error: "Security check failed. Please complete it again." }, { status: 403 });
  }

  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) {
    return NextResponse.json({ error: "Your recovery session is missing or expired. Request a new reset link." }, { status: 401 });
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
