"use client";

import { useEffect, useRef } from "react";

type TurnstileOptions = {
  sitekey: string;
  action: string;
  callback: (token: string) => void;
  "expired-callback": () => void;
  "error-callback": () => void;
  "timeout-callback": () => void;
  theme?: "auto" | "light" | "dark";
};
type TurnstileApi = {
  render: (container: HTMLElement, options: TurnstileOptions) => string;
  remove: (widgetId: string) => void;
};
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_ID = "cloudflare-turnstile-api";

export default function Turnstile({
  onToken,
  action = "admin_auth",
  nonce,
}: {
  onToken: (token: string) => void;
  action?: string;
  nonce?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const callbackRef = useRef(onToken);

  useEffect(() => {
    callbackRef.current = onToken;
  }, [onToken]);

  useEffect(() => {
    const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    if (!siteKey || !containerRef.current) return;

    let widgetId: string | undefined;
    let cancelled = false;
    let script: HTMLScriptElement | null = null;

    const render = () => {
      if (cancelled || widgetId || !window.turnstile || !containerRef.current) return;
      widgetId = window.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        action,
        callback: (token) => callbackRef.current(token),
        "expired-callback": () => callbackRef.current(""),
        "error-callback": () => callbackRef.current(""),
        "timeout-callback": () => callbackRef.current(""),
        theme: "auto",
      });
    };

    if (window.turnstile) {
      render();
    } else {
      const existing = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
      script = existing;
      if (script) {
        if (nonce && !script.nonce) script.nonce = nonce;
        script.addEventListener("load", render);
        if (script.dataset.loaded === "true") render();
      } else {
        script = document.createElement("script");
        script.id = SCRIPT_ID;
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        if (nonce) script.nonce = nonce;
        script.addEventListener("load", () => {
          if (script) script.dataset.loaded = "true";
          render();
        });
        script.addEventListener("error", () => callbackRef.current(""));
        document.head.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
      script?.removeEventListener("load", render);
      if (widgetId && window.turnstile) window.turnstile.remove(widgetId);
    };
  }, [action, nonce]);

  if (!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) {
    return <p role="alert">Security check is not configured. Please contact the site administrator.</p>;
  }

  return <div className="turnstile-container" ref={containerRef} aria-label="Cloudflare security verification" />;
}
