import { ViewTransition } from "react";

/**
 * Page-level directional transition (Next 16 view-transitions guide).
 * Wrap each page's top-level content — not the layout, which persists
 * across navigations so enter/exit would never fire there.
 * `default: "none"` keeps untagged transitions (refresh, Suspense reveal,
 * browser back) silent; links tag forward moves with transitionTypes.
 */
export default function DirectionalTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition
      enter={{ "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" }}
      exit={{ "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" }}
      default="none"
    >
      {children}
    </ViewTransition>
  );
}
