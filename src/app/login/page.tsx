import Link from "next/link";
import LoginForm from "./login-form";
export default function LoginPage(){return <main><nav className="nav"><Link className="brand" href="/">12<span>â€”</span>N</Link><span className="eyebrow">ADMINISTRATOR ACCESS</span></nav><section className="admin-shell"><span className="eyebrow">PRIVATE AREA Â· ONE ADMINISTRATOR</span><h1>Welcome <em>back.</em></h1><p>Use your registered passkey or administrator password. Email recovery is available if SMTP delivery is configured.</p><LoginForm/><Link className="back" href="/">? Back to public site</Link></section></main>}
