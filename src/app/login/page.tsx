import Link from "next/link";
import DirectionalTransition from "@/components/directional-transition";
import LoginForm from "./login-form";

export default function LoginPage() {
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
            Use your passkey if you have one set up. Otherwise, use the admin password
            below — or have a reset link emailed to you.
          </p>
          <LoginForm />
          <Link className="back" href="/" transitionTypes={["nav-back"]}>
            <span aria-hidden="true">←</span> Back to public site
          </Link>
        </section>
      </main>
    </DirectionalTransition>
  );
}
