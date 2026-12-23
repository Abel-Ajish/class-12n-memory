"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function PasskeyManager() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function register() {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      if (!window.isSecureContext || !("PublicKeyCredential" in window)) {
        setMessage("This browser or connection does not support passkeys. Open the production site in a supported browser over HTTPS.");
        return;
      }
      const supabase = createClient();
      const { data, error } = await supabase.auth.registerPasskey();
      if (error) {
        setMessage(`Could not register passkey: ${error.message}`);
      } else {
        setMessage(`Passkey registered successfully${data?.friendly_name ? ` (${data.friendly_name})` : ""}. Keep your password or recovery method available as a backup.`);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Passkey registration was cancelled or failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="admin-panel">
      <span className="eyebrow">ACCOUNT SECURITY</span>
      <h2>Passkey sign-in</h2>
      <p>Register this device with Windows Hello, your phone, or a password manager. You must be signed in to add a passkey.</p>
      <button type="button" onClick={register} disabled={busy}>
        {busy ? "Waiting for your device…" : "Register a passkey on this device"}
      </button>
      {message && <p role="status" aria-live="polite">{message}</p>}
    </section>
  );
}
