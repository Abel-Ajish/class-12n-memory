import Link from "next/link";
import DirectionalTransition from "@/components/directional-transition";
import { Header, SiteFooter } from "./shared";

const SECTIONS = [
  { number: "01", title: "The people", label: "SIGNATURE WALL", href: "/signatures", description: "A small mark from everyone who made this room ours.", tone: "rose", symbol: "✳" },
  { number: "02", title: "The moments", label: "PHOTO ARCHIVE", href: "/memories", description: "The trips, the ordinary days, and everything in between.", tone: "blue", symbol: "▧" },
  { number: "03", title: "The words", label: "CLASS MESSAGES", href: "/messages", description: "Things we wanted each other to remember.", tone: "gold", symbol: "“" },
] as const;

export default function Home() {
  return (
    <DirectionalTransition>
      <Header />
      <main id="main-content" className="archive-home">
        <section className="home-hero" aria-labelledby="hero-title">
          <div className="home-hero-copy">
            <p className="archive-kicker"><span className="kicker-dot" /> THE INDIAN SCHOOL <span>/</span> CLASS 12-N <span>/</span> 2026—27</p>
            <h1 id="hero-title">A year<br />that stays<span className="hero-period">.</span></h1>
            <p className="hero-subtitle">Not a feed. Not a highlight reel. Just the people, photographs and little things that made this year <em>ours.</em></p>
            <div className="hero-actions">
              <Link className="primary-link" href="/memories" transitionTypes={["nav-forward"]}>Explore the archive <span aria-hidden="true">↗</span></Link>
              <span className="hero-note">A keepsake by 12-N, for 12-N.</span>
            </div>
          </div>
          <aside className="yearbook-art" aria-label="Class 12-N yearbook, 2026 to 2027">
            <div className="art-topline"><span>THE YEARBOOK</span><span>VOL. 01 / 2026—27</span></div>
            <div className="art-monogram">12<span>—</span>N</div>
            <div className="art-rule" />
            <div className="art-bottomline"><span>THE INDIAN SCHOOL</span><strong>39 STORIES. ONE CLASS.</strong></div>
            <span className="art-index" aria-hidden="true">12N</span>
          </aside>
          <div className="hero-bottomline"><span>SCROLL TO REMEMBER</span><a href="#the-archive" aria-label="Scroll to the archive">↓</a><span>EST. 2026 · CLASS XII</span></div>
        </section>

        <section className="archive-intro" aria-label="About this archive">
          <p className="archive-kicker">A PLACE TO COME BACK TO</p>
          <p className="intro-statement">One classroom. A hundred ordinary days. A thousand things we’ll remember differently — and a few we’ll never forget.</p>
          <span className="intro-aside">Collected with care.<br />Shared with our class.</span>
        </section>

        <section className="archive-sections" id="the-archive" aria-labelledby="archive-title">
          <div className="section-heading-row">
            <div><p className="archive-kicker">OPEN THE ARCHIVE</p><h2 id="archive-title">Three ways<br />back <em>there.</em></h2></div>
            <p className="section-side-note">Every part holds a different piece<br />of the same year.</p>
          </div>
          <div className="archive-card-grid">
            {SECTIONS.map((section) => (
              <Link className={`archive-card archive-card-${section.tone}`} href={section.href} key={section.number} transitionTypes={["nav-forward"]}>
                <div className="archive-card-top"><span>{section.number} / 03</span><span aria-hidden="true">{section.symbol}</span></div>
                <div className="archive-card-content"><span className="archive-card-label">{section.label}</span><h3>{section.title}<span>.</span></h3><p>{section.description}</p></div>
                <span className="archive-card-arrow" aria-hidden="true">↗</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="closing-note">
          <span className="archive-kicker">WHENEVER YOU NEED IT</span>
          <p>Come back whenever you miss <em>this.</em></p>
          <span className="closing-signature">— Class 12-N · 2026—2027</span>
        </section>
      </main>
      <SiteFooter />
    </DirectionalTransition>
  );
}
