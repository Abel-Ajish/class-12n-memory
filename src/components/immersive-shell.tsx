"use client";

import { useEffect, useState } from "react";

export default function ImmersiveShell({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [motionEnabled, setMotionEnabled] = useState(false);
  const [motionAvailable, setMotionAvailable] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("12n-theme");
    const initial = saved === "dark" || saved === "light" ? saved : (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    setTheme(initial);
    document.documentElement.dataset.theme = initial;
    setMotionAvailable("DeviceOrientationEvent" in window || "DeviceMotionEvent" in window);

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const update = (x: number, y: number) => {
      if (reduce) return;
      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        document.documentElement.style.setProperty("--pointer-x", x.toFixed(3));
        document.documentElement.style.setProperty("--pointer-y", y.toFixed(3));
        document.documentElement.style.setProperty("--pointer-shift-x", ((x - 0.5) * 34).toFixed(1) + "px");
        document.documentElement.style.setProperty("--pointer-shift-y", ((y - 0.5) * 26).toFixed(1) + "px");
      });
    };
    const onPointer = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      update(event.clientX / Math.max(window.innerWidth, 1), event.clientY / Math.max(window.innerHeight, 1));
    };
    const onScroll = () => {
      if (reduce) return;
      document.documentElement.style.setProperty("--scroll-y", String(window.scrollY));
      document.documentElement.style.setProperty("--scroll-shift", (window.scrollY * 0.13).toFixed(1) + "px");
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("12n-theme", theme);
  }, [theme]);

  useEffect(() => {
    if (!motionEnabled) return;
    const onOrientation = (event: DeviceOrientationEvent) => {
      if (event.gamma == null || event.beta == null) return;
      const x = Math.max(0, Math.min(1, 0.5 + event.gamma / 90));
      const y = Math.max(0, Math.min(1, 0.5 + (event.beta - 35) / 120));
      document.documentElement.style.setProperty("--pointer-x", x.toFixed(3));
      document.documentElement.style.setProperty("--pointer-y", y.toFixed(3));
      document.documentElement.style.setProperty("--pointer-shift-x", ((x - 0.5) * 34).toFixed(1) + "px");
      document.documentElement.style.setProperty("--pointer-shift-y", ((y - 0.5) * 26).toFixed(1) + "px");
    };
    window.addEventListener("deviceorientation", onOrientation, true);
    return () => window.removeEventListener("deviceorientation", onOrientation, true);
  }, [motionEnabled]);

  const enableMotion = async () => {
    const Orientation = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
    if (Orientation?.requestPermission) {
      try {
        const permission = await Orientation.requestPermission();
        if (permission !== "granted") return;
      } catch {
        return;
      }
    }
    setMotionEnabled(true);
  };

  return <>
    {children}
    <div className="immersive-controls" aria-label="Display controls">
      <button className="display-control theme-control" type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} title={theme === "dark" ? "Light mode" : "Dark mode"}>
        <span aria-hidden="true">{theme === "dark" ? "☼" : "◐"}</span><span>{theme === "dark" ? "LIGHT" : "DARK"}</span>
      </button>
      {motionAvailable && <button className={`display-control motion-control ${motionEnabled ? "is-active" : ""}`} type="button" onClick={motionEnabled ? () => setMotionEnabled(false) : enableMotion} aria-pressed={motionEnabled} title="Use your phone movement to shift the background">
        <span aria-hidden="true">✳</span><span>{motionEnabled ? "MOTION ON" : "MOTION"}</span>
      </button>}
    </div>
  </>;
}
