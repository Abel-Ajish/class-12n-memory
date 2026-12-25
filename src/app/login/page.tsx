import Link from "next/link";
import { headers } from "next/headers";
import DirectionalTransition from "@/components/directional-transition";
import LoginForm from "./login-form";

export default async function LoginPage() {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return <DirectionalTransition><main id="main-content" className="auth-page">
    <header className="auth-top"><Link className="archive-brand" href="/" transitionTypes={["nav-back"]}><span className="brand-mark">12<span>—</span>N</span><span className="brand-caption">OUR YEARBOOK<br />2026—2027</span></Link><span className="archive-kicker">PRIVATE AREA / ADMINISTRATORS</span></header>
    <div className="auth-layout"><section className="auth-story"><p className="archive-kicker">BEHIND THE ARCHIVE</p><h1>Keep the<br /><em>memories safe.</em></h1><p>Administrator access is reserved for the people entrusted with looking after this collection.</p><Link href="/" className="auth-back" transitionTypes={["nav-back"]}>← Back to the public archive</Link></section>
      <section className="auth-panel" aria-labelledby="page-title"><span className="auth-panel-index">SECURE SIGN-IN / 01</span><h2 id="page-title">Welcome back.</h2><p>Sign in with your registered passkey or administrator password.</p><LoginForm nonce={nonce} /></section></div>
    <footer className="auth-footer">12—N · THE INDIAN SCHOOL · 2026—2027</footer>
  </main></DirectionalTransition>;
}
