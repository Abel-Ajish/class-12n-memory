"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/signatures", label: "Signatures" },
  { href: "/memories", label: "Memories" },
  { href: "/messages", label: "Messages" },
] as const;

export default function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="nav">
      <Link className="brand" href="/" transitionTypes={["nav-back"]} aria-label="12-N — home">
        12<span aria-hidden="true">—</span>N
      </Link>
      <nav className="navlinks" aria-label="Primary">
        {ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            transitionTypes={["nav-forward"]}
            aria-current={pathname === item.href ? "page" : undefined}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <Link className="admin-link" href="/admin" transitionTypes={["nav-forward"]}>
        Admin <span aria-hidden="true">↗</span>
      </Link>
    </header>
  );
}
