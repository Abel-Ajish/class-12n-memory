import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  // Some Supabase email templates redirect to the project Site URL instead
  // of the per-request emailRedirectTo. Route any returned PKCE code through
  // the server callback so it is exchanged into secure HTTP-only cookies.
  if (request.nextUrl.searchParams.has("code") && request.nextUrl.pathname !== "/auth/confirm") {
    const callbackUrl = request.nextUrl.clone();
    callbackUrl.pathname = "/auth/confirm";
    return NextResponse.rewrite(callbackUrl);
  }

  return updateSession(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
