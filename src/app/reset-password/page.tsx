import { redirect } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { ADMIN_EMAIL } from "@/lib/admin";
import ResetPasswordForm from "./reset-password-form";

export default async function ResetPasswordPage() {
  // The recovery callback must establish a valid Supabase session first.
  // Do not expose the password-change form to anonymous visitors or other users.
  if (!isSupabaseConfigured() || !ADMIN_EMAIL) redirect("/login");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.email?.toLowerCase() !== ADMIN_EMAIL) redirect("/login");
  const { data: admin } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!admin) redirect("/login");
  return <ResetPasswordForm />;
}
