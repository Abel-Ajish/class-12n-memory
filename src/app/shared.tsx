import Link from "next/link";
import SiteHeader from "@/components/site-header";
export { SiteHeader as Header };

export function EmptyState({ title, body }: { title: string; body: string }) {
  return <div className="archive-empty" role="status"><span className="archive-kicker">NOT PUBLISHED YET</span><span className="empty-symbol" aria-hidden="true">✳</span><h2>{title}</h2><p>{body}</p><Link className="primary-link" href="/" transitionTypes={["nav-back"]}>Back to the beginning <span aria-hidden="true">↗</span></Link></div>;
}
export function SiteFooter() {
  return <footer className="archive-footer"><span className="footer-brand">12—N <i>·</i> THE INDIAN SCHOOL</span><span>MADE OF MOMENTS. KEPT BY US.</span><span>2026—2027 <b>©</b></span></footer>;
}
