"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ADMIN_EMAIL } from "@/lib/admin";
import Turnstile from "@/components/turnstile";

export default function LoginForm({ nonce }: { nonce?: string }) {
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
    await withBusy(async () => {
      // Supabase verifies the WebAuthn assertion server-side. Its passkey API
      // does not accept a CAPTCHA token, so Turnstile is not claimed as a
      // protection for this flow.
      const { error } = await createClient().auth.signInWithPasskey();
      if (error) throw new Error("Passkey sign-in failed: " + error.message);
      await openDashboard();
    });
  }

  async function signInPassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!checkAdminEmail()) return;
    if (!captchaToken) {
      setMessage("Complete the security check before signing in.");
      return;
    }
    await withBusy(async () => {
      const { error } = await createClient().auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
        options: { captchaToken },
      });
      if (error) throw new Error("Password sign-in failed: " + error.message);
      await openDashboard();
    });
    setCaptchaToken("");
    setCaptchaKey((key) => key + 1);
  }

  async function sendRecoveryLink() {
    if (!checkAdminEmail()) return;
    if (!captchaToken) {
      setMessage("Complete the security check before requesting a reset link.");
      return;
    }
    await withBusy(async () => {
      const response = await fetch("/api/auth/request-password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({ email: ADMIN_EMAIL, captchaToken }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(typeof result.error === "string" ? result.error : "Unable to send the password reset email.");
      }
      setMessage(
        typeof result.message === "string"
          ? result.message
          : "Password reset email requested. Open its link in this same browser.",
      );
    });
    setCaptchaToken("");
    setCaptchaKey((key) => key + 1);
  }

  const disabled = busy || redirecting;

  return (
    <div className={"login-form" + (redirecting ? " is-redirecting" : "")}>
      <button className="passkey-button" type="button" onClick={signInPasskey} disabled={disabled}>
        {busy || redirecting ? <span className="button-spinner" aria-hidden="true" /> : <span className="button-icon" aria-hidden="true">⌑</span>}
        {redirecting ? "Opening dashboard…" : busy ? "Waiting for authenticator…" : "Sign in with a passkey"}
        {!disabled && <span className="button-arrow" aria-hidden="true">↗</span>}
      </button>
      <p className="eyebrow login-divider">Or use the admin password</p>
      <form onSubmit={signInPassword}>
        <label htmlFor="email">Administrator email</label>
        <input
          id="email"
          name="email"
          type="email"
          value={email}
          placeholder="you@example.com"
          spellCheck={false}
          onChange={(event) => setEmail(event.target.value)}
          required
          autoComplete="username webauthn"
          disabled={disabled}
        />
        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          required
          disabled={disabled}
        />
        <Turnstile key={captchaKey} action="admin_auth" nonce={nonce} onToken={setCaptchaToken} />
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
