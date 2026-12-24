import Link from "next/link";
import { headers } from "next/headers";
import DirectionalTransition from "@/components/directional-transition";
import LoginForm from "./login-form";

export default async function LoginPage() {
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <DirectionalTransition>
      <main id="main-content">
        <header className="nav">
          <Link className="brand" href="/" transitionTypes={["nav-back"]} aria-label="12-N — home">
            12<span aria-hidden="true">—</span>N
          </Link>
          <span className="eyebrow">Administrator access</span>
        </header>
        <section className="admin-shell" aria-labelledby="page-title">
          <p className="eyebrow">Admin sign-in</p>
          <h1 id="page-title">Sign <em>in.</em></h1>
          <p>
            Use your registered passkey for WebAuthn sign-in, or use the administrator
            password. Turnstile verification protects password sign-in and recovery.
          </p>
          <LoginForm nonce={nonce} />
          <Link className="back" href="/" transitionTypes={["nav-back"]}>
            <span aria-hidden="true">←</span> Back to public site
          </Link>
        </section>
      </main>
    </DirectionalTransition>
  );
}
