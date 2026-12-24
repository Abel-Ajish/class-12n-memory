"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ADMIN_EMAIL } from "@/lib/admin";
const SITE_URL = "https://class-12n-memory.vercel.app";

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function withBusy(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      await action();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The request failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function checkAdminEmail() {
    if (email.trim().toLowerCase() !== ADMIN_EMAIL) {
      setMessage("This account is not authorised.");
      return false;
    }
    return true;
  }

  async function signInPasskey() {
    await withBusy(async () => {
      const { error } = await createClient().auth.signInWithPasskey();
      if (error) setMessage(`Passkey sign-in failed: ${error.message}`);
      else { router.push("/admin"); router.refresh(); }
    });
  }

  async function signInPassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!checkAdminEmail()) return;
    await withBusy(async () => {
      const { error } = await createClient().auth.signInWithPassword({ email: ADMIN_EMAIL, password });
      if (error) setMessage(`Password sign-in failed: ${error.message}`);
      else { router.push("/admin"); router.refresh(); }
    });
  }

  async function sendRecoveryLink() {
    if (!checkAdminEmail()) return;
    await withBusy(async () => {
      const redirectTo = `${SITE_URL}/auth/confirm?next=/reset-password`;
      const { error } = await createClient().auth.resetPasswordForEmail(ADMIN_EMAIL, { redirectTo });
      setMessage(error
        ? `Unable to send the password reset email: ${error.message}`
        : "Password reset email requested. Check your inbox, then follow its link to choose a new password.");
    });
  }

  return (
    <div className="login-form">
      <button type="button" onClick={signInPasskey} disabled={busy}>
        {busy ? "Please wait…" : "Sign in with a passkey"}
      </button>
      <p className="eyebrow">Or use the admin password</p>
      <form onSubmit={signInPassword}>
        <label htmlFor="email">Administrator email</label>
        <input id="email" name="email" type="email" value={email} placeholder="you@example.com" spellCheck={false}
          onChange={(event) => setEmail(event.target.value)} required autoComplete="username webauthn" disabled={busy} />
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" value={password}
          onChange={(event) => setPassword(event.target.value)} autoComplete="current-password"
          required disabled={busy} />
        <button type="submit" disabled={busy || !password}>
          {busy ? "Signing in…" : "Sign in with password"}
        </button>
      </form>
      <button className="quiet-button" type="button" onClick={sendRecoveryLink} disabled={busy}>
        Email me a reset link
      </button>
      {message && <p role="status" aria-live="polite">{message}</p>}
    </div>
  );
}
