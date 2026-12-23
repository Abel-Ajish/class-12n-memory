"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const ADMIN_EMAIL = "admin@example.com";

export default function LoginForm() {
  const [email, setEmail] = useState(ADMIN_EMAIL);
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
      setMessage(error instanceof Error ? error.message : "The sign-in request failed. Please try again.");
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
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPasskey();
      if (error) setMessage(`Passkey sign-in failed: ${error.message}`);
      else window.location.assign("/admin");
    });
  }

  async function signInPassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!checkAdminEmail()) return;
    await withBusy(async () => {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: ADMIN_EMAIL,
        password,
      });
      if (error) setMessage(`Password sign-in failed: ${error.message}`);
      else window.location.assign("/admin");
    });
  }

  async function sendRecoveryLink() {
    if (!checkAdminEmail()) return;
    await withBusy(async () => {
      const supabase = createClient();
      const emailRedirectTo = new URL("/auth/confirm", window.location.origin).toString();
      const { error } = await supabase.auth.signInWithOtp({
        email: ADMIN_EMAIL,
        options: { emailRedirectTo, shouldCreateUser: false },
      });
      setMessage(error
        ? `Unable to send the recovery link: ${error.message}`
        : "If email delivery is configured, a secure recovery link will arrive in your inbox.");
    });
  }

  return (
    <div className="login-form">
      <button type="button" onClick={signInPasskey} disabled={busy}>
        {busy ? "Please wait…" : "Sign in with a passkey"}
      </button>
      <p className="eyebrow">OR USE YOUR ADMIN PASSWORD</p>
      <form onSubmit={signInPassword}>
        <label htmlFor="email">Administrator email</label>
        <input
          id="email"
          name="email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          autoComplete="username"
          disabled={busy}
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
          disabled={busy}
        />
        <button type="submit" disabled={busy || !password}>
          {busy ? "Signing in…" : "Sign in with password"}
        </button>
      </form>
      <button className="quiet-button" type="button" onClick={sendRecoveryLink} disabled={busy}>
        Email me a recovery link
      </button>
      {message && <p role="status" aria-live="polite">{message}</p>}
    </div>
  );
}
