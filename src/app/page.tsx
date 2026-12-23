import Link from "next/link";

const cards = [
  { n: "01", title: "The people", desc: "Thirty-nine names. Countless little stories.", href: "/signatures", tag: "SIGNATURE WALL" },
  { n: "02", title: "The moments", desc: "The ordinary days that became unforgettable.", href: "/memories", tag: "PHOTO ALBUMS" },
  { n: "03", title: "The words", desc: "A few things we wanted to leave with each other.", href: "/messages", tag: "MESSAGES" },
];

export default function Home() {
  return <main>
    <nav className="nav"><Link className="brand" href="/">12<span>—</span>N</Link><div className="navlinks"><Link href="/signatures">Signatures</Link><Link href="/memories">Memories</Link><Link href="/messages">Messages</Link></div><Link className="admin-link" href="/admin">Admin ?</Link></nav>
    <section className="hero">
      <div className="eyebrow"><span className="dot"/> THE INDIAN SCHOOL · CLASS OF 2026–27</div>
      <h1>Some things<br/>stay <em>with us.</em></h1>
      <p className="intro">One class. Thirty-nine different stories.<br/>A little place to keep the moments that made us, us.</p>
      <a className="scroll" href="#collection">SCROLL TO REMEMBER <span>?</span></a>
      <div className="hero-stamp"><span>12—N</span><small>THE YEAR<br/>WE SHARED</small><b>26<br/>—<br/>27</b></div>
      <div className="hero-line"/>
    </section>
    <section className="collection" id="collection">
      <div className="section-head"><div><span className="eyebrow">A LITTLE TIME CAPSULE</span><h2>Made of <em>moments.</em></h2></div><span className="count">01 — 03</span></div>
      <div className="cards">{cards.map((c)=><Link className="feature-card" href={c.href} key={c.n}><div className="card-top"><span>{c.n}</span><span>?</span></div><div><span className="card-tag">{c.tag}</span><h3>{c.title}</h3><p>{c.desc}</p></div></Link>)}</div>
    </section>
    <footer><span>12—N · 2026–2027</span><span>MADE TO REMEMBER, NOT TO FORGET.</span><Link href="/admin">ADMIN</Link></footer>
  </main>;
}
