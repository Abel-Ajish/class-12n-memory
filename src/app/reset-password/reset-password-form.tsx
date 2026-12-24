"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Turnstile from "@/components/turnstile";

export default function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaKey, setCaptchaKey] = useState(0);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (password.length < 8) {
      setMessage("Use at least 8 characters.");
      return;
    }
    if (!captchaToken) {
      setMessage("Complete the security check before changing your password.");
      return;
    }
    if (password !== confirm) {
      setMessage("The passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/auth/update-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, captchaToken }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update the password.");
      router.push("/admin");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update the password.");
    } finally {
      setBusy(false);
      setCaptchaToken("");
      setCaptchaKey((key) => key + 1);
    }
  }

  return (
    <main id="main-content">
      <header className="nav"><Link className="brand" href="/" transitionTypes={["nav-back"]} aria-label="12-N — home">12<span aria-hidden="true">—</span>N</Link><span className="eyebrow">ACCOUNT RECOVERY</span></header>
      <section className="admin-shell">
        <span className="eyebrow">SECURE ADMINISTRATOR ACCESS</span>
        <h1>Choose a <em>password.</em></h1>
        <p>Enter a new password for the administrator account. Use at least 8 characters.</p>
        <form className="login-form" onSubmit={submit}>
          <label htmlFor="new-password">New password</label>
          <input id="new-password" type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" required disabled={busy} />
          <label htmlFor="confirm-password">Confirm new password</label>
          <input id="confirm-password" type="password" value={confirm} onChange={e => setConfirm(e.target.value)} autoComplete="new-password" required disabled={busy} />
          <Turnstile key={captchaKey} onToken={setCaptchaToken} />
          <button type="submit" disabled={busy || !password || !confirm || !captchaToken}>{busy ? "Saving…" : "Set new password"}</button>
          {message && <p role="status" aria-live="polite">{message}</p>}
        </form>
      </section>
    </main>
  );
}
