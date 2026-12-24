"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Turnstile from "@/components/turnstile";

export default function ResetPasswordForm({ nonce }: { nonce?: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaKey, setCaptchaKey] = useState(0);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setMessage("");

    if (password.length < 12 || password.length > 128) {
      setMessage("Use a password between 12 and 128 characters.");
      return;
    }
    if (password !== confirm) {
      setMessage("The passwords do not match.");
      return;
    }
    if (!captchaToken) {
      setMessage("Complete the security check before changing your password.");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/auth/update-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({ password, captchaToken }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setMessage(typeof result.error === "string"
          ? result.error
          : "Could not update the password. Request a new reset link and try again.");
        return;
      }
      router.replace("/login?password=updated");
      router.refresh();
    } catch {
      setMessage("Unable to update your password. Check your connection and try again.");
    } finally {
      setBusy(false);
      setCaptchaToken("");
      setCaptchaKey((key) => key + 1);
    }
  }

  return (
    <main id="main-content">
      <header className="nav">
        <Link className="brand" href="/" transitionTypes={["nav-back"]} aria-label="12-N — home">
          12<span aria-hidden="true">—</span>N
        </Link>
        <span className="eyebrow">ACCOUNT RECOVERY</span>
      </header>
      <section className="admin-shell">
        <span className="eyebrow">SECURE ADMINISTRATOR ACCESS</span>
        <h1>Choose a <em>password.</em></h1>
        <p>Enter a new password for the administrator account. Use 12–128 characters.</p>
        <form className="login-form" onSubmit={submit}>
          <label htmlFor="new-password">New password</label>
          <input
            id="new-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
            minLength={12}
            maxLength={128}
            required
            disabled={busy}
          />
          <label htmlFor="confirm-password">Confirm new password</label>
          <input
            id="confirm-password"
            type="password"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            autoComplete="new-password"
            maxLength={128}
            required
            disabled={busy}
          />
          <Turnstile key={captchaKey} action="password_reset" nonce={nonce} onToken={setCaptchaToken} />
          <button type="submit" disabled={busy || !password || !confirm || !captchaToken}>
            {busy ? "Saving…" : "Set new password"}
          </button>
          {message && <p role="status" aria-live="polite">{message}</p>}
        </form>
      </section>
    </main>
  );
}
