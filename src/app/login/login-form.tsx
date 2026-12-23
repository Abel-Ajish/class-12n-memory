"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const ADMIN_EMAIL = "admin@example.com";

export default function LoginForm() {
  const [email, setEmail] = useState(ADMIN_EMAIL);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const normalizedEmail = email.trim().toLowerCase();
    if (normalizedEmail !== ADMIN_EMAIL) {
      setMessage("This account is not authorised.");
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      const supabase = createClient();
      const emailRedirectTo = new URL("/auth/confirm", window.location.origin).toString();
      const { error } = await supabase.auth.signInWithOtp({
        email: normalizedEmail,
        options: {
          emailRedirectTo,
          shouldCreateUser: true,
        },
      });

      if (error) {
        setMessage(`Unable to send the sign-in link: ${error.message}`);
      } else {
        setMessage("If this address is authorised, a secure sign-in link has been requested. Check your inbox and spam folder.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? `Sign-in request failed: ${error.message}` : "Sign-in request failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="login-form" onSubmit={submit}>
      <label htmlFor="email">Administrator email</label>
      <input
        id="email"
        name="email"
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        required
        autoComplete="email"
        disabled={busy}
      />
      <button type="submit" disabled={busy}>
        {busy ? "Sending…" : "Send secure sign-in link"}
      </button>
      {message && <p role="status" aria-live="polite">{message}</p>}
    </form>
  );
}
