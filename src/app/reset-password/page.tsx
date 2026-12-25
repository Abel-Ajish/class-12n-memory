import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { ADMIN_EMAIL } from "@/lib/admin";
import { hasValidResetIntent } from "@/lib/auth/reset-intent";
import ResetPasswordForm from "./reset-password-form";
import DirectionalTransition from "@/components/directional-transition";

export default async function ResetPasswordPage() {
  if (!isSupabaseConfigured() || !ADMIN_EMAIL) redirect("/login");

  const supabase = await createClient();
  const [{ data: { user } }, { data: claimsData }] = await Promise.all([
    supabase.auth.getUser(),
    supabase.auth.getClaims(),
  ]);
  const claims = (claimsData as { claims?: unknown } | null)?.claims as Record<string, unknown> | null;
  const sessionId = typeof claims?.session_id === "string" ? claims.session_id : "";

  if (!user || claims?.sub !== user.id || user.email?.toLowerCase() !== ADMIN_EMAIL || !sessionId) {
    redirect("/login?error=recovery-required");
  }

  const { data: admin, error } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !admin || !(await hasValidResetIntent(user.id, sessionId))) {
    redirect("/login?error=recovery-required");
  }

  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return <DirectionalTransition><ResetPasswordForm nonce={nonce} /></DirectionalTransition>;
}
