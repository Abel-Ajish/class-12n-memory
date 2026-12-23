import Link from "next/link";

const cards = [
  { n: "01", title: "The people", desc: "Thirty-nine names. Countless little stories.", href: "/signatures", tag: "THE SIGNATURE ARCHIVE", note: "Leave a mark. Keep a memory.", mark: "✳" },
  { n: "02", title: "The moments", desc: "The ordinary days that became unforgettable.", href: "/memories", tag: "THE PHOTO JOURNAL", note: "A thousand little time capsules.", mark: "▧" },
  { n: "03", title: "The words", desc: "A few things we wanted to leave with each other.", href: "/messages", tag: "LETTERS TO OURSELVES", note: "Words that stay long after.", mark: "“" },
];

export default function Home() {
  return <main>
    <nav className="nav"><Link className="brand" href="/">12<span>—</span>N</Link><div className="navlinks"><Link href="/signatures">The people</Link><Link href="/memories">The moments</Link><Link href="/messages">The words</Link></div><Link className="admin-link" href="/admin">ADMIN ↗</Link></nav>
    <section className="hero">
      <div className="eyebrow"><span className="dot"/> THE INDIAN SCHOOL <span aria-hidden="true">/</span> CLASS OF 2026—27</div>
      <h1>WE WERE<br/>HERE<span style={{color:"#e45b3f"}}>.</span><br/><em>Remember?</em></h1>
      <p className="intro">One room. Thirty-nine stories. A hundred little moments that somehow became a lifetime. This is our corner of the internet, kept just the way we remember it.</p>
      <a className="scroll" href="#collection">ENTER THE ARCHIVE <span aria-hidden="true">↓</span></a>
      <div className="hero-stamp" aria-label="12-N, the year we shared, 2026 to 2027"><span>12—N</span><small>THE YEAR<br/>WE SHARED</small><b>2026<br/>—<br/>2027</b></div>
      <div className="hero-line"/>
    </section>
    <section className="collection" id="collection">
      <div className="section-head"><div><span className="eyebrow">AN OPEN ARCHIVE / ISSUE NO. 01</span><h2>Keep the <em>good bits.</em></h2></div><span className="count">01 — 03</span></div>
      <div className="cards">{cards.map((c)=><Link className="feature-card" href={c.href} key={c.n}><div className="card-top"><span>{c.n} / 03</span><span aria-hidden="true">{c.mark}</span></div><div><span className="card-tag">{c.tag}</span><h3>{c.title}</h3><p>{c.desc}</p><span className="eyebrow">{c.note}</span></div></Link>)}</div>
    </section>
    <footer><span>12—N · THE INDIAN SCHOOL · 2026—2027</span><span>MADE OF PEOPLE, PLACES & LITTLE MOMENTS.</span><Link href="/admin">PRIVATE ADMIN ↗</Link></footer>
  </main>;
}
