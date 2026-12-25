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

  const toggleTheme = () => writeTheme(theme === "dark" ? "light" : "dark");

  return (
    <>
      <div className="site-content">{children}</div>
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
