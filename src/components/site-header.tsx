"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [{ href: "/signatures", label: "Signatures", number: "01" }, { href: "/memories", label: "Memories", number: "02" }, { href: "/messages", label: "Messages", number: "03" }] as const;
export default function SiteHeader() {
  const pathname = usePathname();
  return <header className="archive-nav">
    <Link className="archive-brand" href="/" transitionTypes={["nav-back"]} aria-label="12-N — home"><span className="brand-mark">12<span>—</span>N</span><span className="brand-caption">OUR YEARBOOK<br />2026—2027</span></Link>
    <nav className="archive-navlinks" aria-label="Primary">{ITEMS.map((item)=><Link key={item.href} href={item.href} transitionTypes={["nav-forward"]} aria-current={pathname===item.href ? "page" : undefined}><span>{item.number}</span>{item.label}</Link>)}</nav>
    {pathname.startsWith("/admin") ? <Link className="archive-admin-link" href="/" transitionTypes={["nav-back"]}>VIEW SITE <span aria-hidden="true">↗</span></Link> : <Link className="archive-admin-link" href="/login" transitionTypes={["nav-forward"]}>ADMIN <span aria-hidden="true">↗</span></Link>}
  </header>;
}
