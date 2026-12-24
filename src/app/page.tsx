import Link from "next/link";
import { ViewTransition } from "react";
import DirectionalTransition from "@/components/directional-transition";
import { Header, SiteFooter } from "./shared";

const CARDS = [
  {
    n: "01",
    title: "Signatures",
    desc: "Everyone in the class signed the wall in their own handwriting.",
    href: "/signatures",
    note: "One wall, all 39 names.",
    mark: "✳",
  },
  {
    n: "02",
    title: "Memories",
    desc: "Photos from trips, ordinary school days, and the last week of term.",
    href: "/memories",
    note: "In albums, as they happened.",
    mark: "▧",
  },
  {
    n: "03",
    title: "Messages",
    desc: "Short notes classmates wrote to each other before leaving.",
    href: "/messages",
    note: "Read over, then published.",
    mark: "“",
  },
] as const;

export default function Home() {
  return (
    <DirectionalTransition>
      <Header />
      <main id="main-content">
        <section className="hero" aria-labelledby="hero-title">
          <p className="eyebrow">
            <span className="dot" aria-hidden="true" /> The Indian School <span aria-hidden="true">/</span> Class 12-N, 2026–27
          </p>
          <h1 id="hero-title">
            We were<br />here<span className="accent">.</span><br /><em>Remember?</em>
          </h1>
          <p className="intro">
            This is where our year lives now: the signatures on one wall, the photos we took
            along the way, and the notes we left each other at the end. Nothing here was posted
            without being checked first, and nothing else will be — it is a record, not a feed.
          </p>
          <a className="scroll" href="#collection">
            See what&rsquo;s inside <span aria-hidden="true">↓</span>
          </a>
          <div className="hero-stamp" role="img" aria-label="12-N, the year we shared, 2026 to 2027">
            <span aria-hidden="true">12—N</span>
            <small aria-hidden="true">Class of</small>
            <b aria-hidden="true">2026<br />—<br />2027</b>
          </div>
          <div className="hero-line" aria-hidden="true" />
        </section>

        <section className="collection" id="collection" aria-labelledby="collection-title">
          <div className="section-head">
            <div>
              <p className="eyebrow">Contents</p>
              <h2 id="collection-title">People, photos, <em>notes.</em></h2>
            </div>
          </div>
          <ul className="cards" role="list">
            {CARDS.map((card) => (
              <ViewTransition key={card.n}>
                <li>
                  <Link
                    className="feature-card"
                    href={card.href}
                    transitionTypes={["nav-forward"]}
                    aria-label={card.title}
                  >
                    <span className="card-top">
                      <span>{card.n} / 03</span>
                      <span aria-hidden="true">{card.mark}</span>
                    </span>
                    <span className="card-body">
                      <span className="feature-card-title">{card.title}</span>
                      <span className="feature-card-desc">{card.desc}</span>
                      <span className="eyebrow">{card.note}</span>
                    </span>
                  </Link>
                </li>
              </ViewTransition>
            ))}
          </ul>
        </section>
      </main>
      <SiteFooter />
    </DirectionalTransition>
  );
}
