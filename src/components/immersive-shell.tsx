"use client";

import { useEffect, useSyncExternalStore } from "react";

type Theme = "light" | "dark";
const themeSubscribers = new Set<() => void>();

function subscribeTheme(onStoreChange: () => void) {
  themeSubscribers.add(onStoreChange);
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", onStoreChange);
  return () => {
    themeSubscribers.delete(onStoreChange);
    media.removeEventListener("change", onStoreChange);
  };
}

function getThemeSnapshot(): Theme {
  const saved = window.localStorage.getItem("12n-theme");
  if (saved === "dark" || saved === "light") return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function getServerThemeSnapshot(): Theme { return "light"; }
function writeTheme(next: Theme) {
  window.localStorage.setItem("12n-theme", next);
  document.documentElement.dataset.theme = next;
  themeSubscribers.forEach((notify) => notify());
}

export default function ImmersiveShell({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getServerThemeSnapshot);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      root.style.setProperty("--cursor-x", `${event.clientX}px`);
      root.style.setProperty("--cursor-y", `${event.clientY}px`);
      root.style.setProperty("--pointer-x", String(event.clientX / Math.max(window.innerWidth, 1)));
      root.style.setProperty("--pointer-y", String(event.clientY / Math.max(window.innerHeight, 1)));
      root.dataset.pointerActive = "true";
    };
    const handlePointerLeave = () => { delete root.dataset.pointerActive; };
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", handlePointerLeave);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      document.documentElement.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, []);

  const toggleTheme = () => writeTheme(theme === "dark" ? "light" : "dark");

  return (
    <>
      <div className="site-content">{children}</div>
      <div className="cursor-spotlight" aria-hidden="true" />
      <div className="immersive-controls" aria-label="Display controls">
        <button
          className="display-control theme-control"
          type="button"
          onClick={toggleTheme}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          title={theme === "dark" ? "Light mode" : "Dark mode"}
        >
          <span aria-hidden="true">{theme === "dark" ? "☼" : "◐"}</span>
          <span>{theme === "dark" ? "LIGHT" : "DARK"}</span>
        </button>
      </div>
    </>
  );
}
