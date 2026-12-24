"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ADMIN_EMAIL } from "@/lib/admin";
import Turnstile from "@/components/turnstile";
const SITE_URL = "https://class-12n-memory.vercel.app";

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [message, setMessage] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaKey, setCaptchaKey] = useState(0);

  async function withBusy(action: () => Promise<void>) {
    if (busy || redirecting) return;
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
    if (!ADMIN_EMAIL || email.trim().toLowerCase() !== ADMIN_EMAIL) {
      setMessage("This account is not authorised.");
      return false;
    }
    return true;
  }

  async function openDashboard() {
    setRedirecting(true);
    setMessage("Signed in successfully. Opening your dashboard…");
    router.replace("/admin");
  }

  async function signInPasskey() {
    if (!captchaToken) {
      setMessage("Complete the security check before signing in with a passkey.");
      return;
    }

    await withBusy(async () => {
      // Supabase's passkey API does not currently accept a Turnstile token.
      // Require a completed challenge in this UI before starting WebAuthn.
      const { error } = await createClient().auth.signInWithPasskey();
      if (error) throw new Error(`Passkey sign-in failed: ${error.message}`);
      await openDashboard();
    });
    setCaptchaToken("");
    setCaptchaKey((key) => key + 1);
  }

  async function signInPassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!checkAdminEmail()) return;
    if (!captchaToken) { setMessage("Complete the security check before signing in."); return; }
    await withBusy(async () => {
      const { error } = await createClient().auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
        options: { captchaToken },
      });
      if (error) throw new Error(`Password sign-in failed: ${error.message}`);
      await openDashboard();
    });
    setCaptchaToken("");
    setCaptchaKey((key) => key + 1);
  }

  async function sendRecoveryLink() {
    if (!checkAdminEmail()) return;
    if (!captchaToken) { setMessage("Complete the security check before requesting a reset link."); return; }
    await withBusy(async () => {
      const redirectTo = `${SITE_URL}/auth/confirm?next=/reset-password`;
      const { error } = await createClient().auth.resetPasswordForEmail(ADMIN_EMAIL, { redirectTo, captchaToken });
      setMessage(error
        ? `Unable to send the password reset email: ${error.message}`
        : "Password reset email requested. Check your inbox, then follow its link to choose a new password.");
    });
    setCaptchaToken("");
    setCaptchaKey((key) => key + 1);
  }

  const disabled = busy || redirecting;

  return (
    <div className={`login-form${redirecting ? " is-redirecting" : ""}`}>
      <button className="passkey-button" type="button" onClick={signInPasskey} disabled={disabled}>
        {busy || redirecting ? <span className="button-spinner" aria-hidden="true" /> : <span className="button-icon" aria-hidden="true">⌑</span>}
        {redirecting ? "Opening dashboard…" : busy ? "Waiting for authenticator…" : "Sign in with a passkey"}
        {!disabled && <span className="button-arrow" aria-hidden="true">↗</span>}
      </button>
      <p className="eyebrow login-divider">Or use the admin password</p>
      <form onSubmit={signInPassword}>
        <label htmlFor="email">Administrator email</label>
        <input id="email" name="email" type="email" value={email} placeholder="you@example.com" spellCheck={false}
          onChange={(event) => setEmail(event.target.value)} required autoComplete="username webauthn" disabled={disabled} />
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" value={password}
          onChange={(event) => setPassword(event.target.value)} autoComplete="current-password"
          required disabled={disabled} />
        <Turnstile key={captchaKey} action="admin_auth" onToken={setCaptchaToken} />
        <button className="login-submit" type="submit" disabled={disabled || !password || !email.trim() || !captchaToken}>
          {busy || redirecting ? <span className="button-spinner" aria-hidden="true" /> : null}
          {redirecting ? "Opening dashboard…" : busy ? "Signing in…" : "Continue securely"}
          {!disabled && <span className="button-arrow" aria-hidden="true">→</span>}
        </button>
      </form>
      <button className="quiet-button recovery-button" type="button" onClick={sendRecoveryLink} disabled={disabled || !captchaToken}>
        Email me a reset link
      </button>
      {message && <p className={redirecting ? "login-status is-success" : "login-status"} role="status" aria-live="polite">{message}</p>}
    </div>
  );
}
