import Link from "next/link";
import SiteHeader from "@/components/site-header";

export { SiteHeader as Header };

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="empty" role="status">
      <span className="eyebrow">Not published yet</span>
      <h2>{title}</h2>
      <p>{body}</p>
      <Link className="back" href="/" transitionTypes={["nav-back"]}>
        <span aria-hidden="true">←</span> Back home
      </Link>
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer>
      <span translate="no">12—N · The Indian School · 2026–2027</span>
      <span>Kept by the class, for the class.</span>
      <Link href="/admin" transitionTypes={["nav-forward"]}>
        Admin <span aria-hidden="true">↗</span>
      </Link>
    </footer>
  );
}
