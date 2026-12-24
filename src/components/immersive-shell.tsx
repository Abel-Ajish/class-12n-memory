"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

type Theme = "light" | "dark";

/* Theme lives in an external store (localStorage + media query) read via
   useSyncExternalStore: React hydrates with the server snapshot ("light")
   and then swaps in the client value without a hydration mismatch. */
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

function getServerThemeSnapshot(): Theme {
  return "light";
}

function writeTheme(next: Theme) {
  window.localStorage.setItem("12n-theme", next);
  themeSubscribers.forEach((notify) => notify());
}

const subscribeNoop = () => () => {};
const getMotionAvailableSnapshot = () =>
  window.matchMedia("(pointer: coarse)").matches && "DeviceOrientationEvent" in window;
const getServerMotionAvailableSnapshot = () => false;

export default function ImmersiveShell({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getServerThemeSnapshot);
  const motionAvailable = useSyncExternalStore(
    subscribeNoop,
    getMotionAvailableSnapshot,
    getServerMotionAvailableSnapshot,
  );
  const [motionEnabled, setMotionEnabled] = useState(false);
  const [ripple, setRipple] = useState<{ x: number; y: number; id: number } | null>(null);
  const rippleId = useRef(0);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    let frame = 0;
    let latestX = window.innerWidth / 2;
    let latestY = window.innerHeight / 2;

    const applyPointer = () => {
      frame = 0;
      const x = latestX / Math.max(window.innerWidth, 1);
      const y = latestY / Math.max(window.innerHeight, 1);
      const root = document.documentElement;
      root.style.setProperty("--pointer-x", x.toFixed(4));
      root.style.setProperty("--pointer-y", y.toFixed(4));
      root.style.setProperty("--cursor-x", latestX + "px");
      root.style.setProperty("--cursor-y", latestY + "px");
      root.style.setProperty("--pointer-shift-x", ((x - 0.5) * 44).toFixed(1) + "px");
      root.style.setProperty("--pointer-shift-y", ((y - 0.5) * 36).toFixed(1) + "px");
    };
    const onPointer = (event: PointerEvent) => {
      if (!finePointer || event.pointerType === "touch" || reduceMotion) return;
      latestX = event.clientX;
      latestY = event.clientY;
      if (!frame) frame = requestAnimationFrame(applyPointer);
    };
    let scrollFrame = 0;
    const onScroll = () => {
      if (reduceMotion || scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
        const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
        document.documentElement.style.setProperty("--scroll-progress", progress.toFixed(4));
        document.documentElement.style.setProperty("--scroll-shift", (window.scrollY * 0.16).toFixed(1) + "px");
      });
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
      if (scrollFrame) cancelAnimationFrame(scrollFrame);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const toggleTheme = () => writeTheme(theme === "dark" ? "light" : "dark");

  useEffect(() => {
    if (!motionEnabled) return;
    const onOrientation = (event: DeviceOrientationEvent) => {
      if (event.gamma == null || event.beta == null) return;
      const x = Math.max(0.08, Math.min(0.92, 0.5 + event.gamma / 65));
      const y = Math.max(0.08, Math.min(0.92, 0.5 + (event.beta - 35) / 90));
      const root = document.documentElement;
      root.style.setProperty("--pointer-x", x.toFixed(4));
      root.style.setProperty("--pointer-y", y.toFixed(4));
      root.style.setProperty("--pointer-shift-x", ((x - 0.5) * 44).toFixed(1) + "px");
      root.style.setProperty("--pointer-shift-y", ((y - 0.5) * 36).toFixed(1) + "px");
    };
    window.addEventListener("deviceorientation", onOrientation, true);
    return () => window.removeEventListener("deviceorientation", onOrientation, true);
  }, [motionEnabled]);

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    rippleId.current += 1;
    setRipple({ x: event.clientX, y: event.clientY, id: rippleId.current });
    window.setTimeout(() => setRipple((current) => current?.id === rippleId.current ? null : current), 720);
  };

  const enableMotion = async () => {
    const Orientation = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
    if (Orientation?.requestPermission) {
      try {
        if (await Orientation.requestPermission() !== "granted") return;
      } catch {
        return;
      }
    }
    setMotionEnabled(true);
  };

  return <>
    <div className="parallax-world" aria-hidden="true">
      <span className="parallax-orb parallax-orb-one" />
      <span className="parallax-orb parallax-orb-two" />
      <span className="parallax-orb parallax-orb-three" />
      <span className="parallax-grain" />
    </div>
    <div className="site-content" onClick={handleClick}>{children}</div>
    <div className="cursor-spotlight" aria-hidden="true" />
    {ripple && <span key={ripple.id} className="click-ripple" style={{ left: ripple.x, top: ripple.y }} aria-hidden="true" />}
    <div className="immersive-controls" aria-label="Display controls">
      <button className="display-control theme-control" type="button" onClick={toggleTheme} aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} title={theme === "dark" ? "Light mode" : "Dark mode"}>
        <span aria-hidden="true">{theme === "dark" ? "☼" : "◐"}</span><span>{theme === "dark" ? "LIGHT" : "DARK"}</span>
      </button>
      {motionAvailable && <button className={`display-control motion-control ${motionEnabled ? "is-active" : ""}`} type="button" onClick={motionEnabled ? () => setMotionEnabled(false) : enableMotion} aria-pressed={motionEnabled} title="Use your phone movement to shift the background">
        <span aria-hidden="true">✳</span><span>{motionEnabled ? "MOTION ON" : "MOTION"}</span>
      </button>}
    </div>
  </>;
}
