import Image from "next/image";
import Link from "next/link";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import DirectionalTransition from "@/components/directional-transition";
import { Header, SiteFooter } from "./shared";

type Photo = { id: string; title: string | null; thumbnail_path: string; alt_text: string | null };

export const dynamic = "force-dynamic";

export default async function Home() {
  let photos: Photo[] = [];
  let albumCount = 0;
  let signatureCount = 0;
  let messageCount = 0;

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const [photoResult, albumResult, signatureResult, messageResult] = await Promise.all([
      supabase.from("photos").select("id,title,thumbnail_path,alt_text").eq("published", true).order("created_at", { ascending: false }).limit(8),
      supabase.from("albums").select("id", { count: "exact", head: true }).eq("published", true),
      supabase.from("signatures").select("id", { count: "exact", head: true }).eq("published", true),
      supabase.from("messages").select("id", { count: "exact", head: true }).eq("published", true),
    ]);
    photos = (photoResult.data ?? []) as Photo[];
    albumCount = albumResult.count ?? 0;
    signatureCount = signatureResult.count ?? 0;
    messageCount = messageResult.count ?? 0;
  }

  const lead = photos[0];
  const supporting = photos.slice(1, 4);

  return (
    <DirectionalTransition>
      <Header />
      <main id="main-content" className="yearbook-home">
        <section className="yearbook-cover" aria-labelledby="cover-title">
          <div className="cover-meta"><span>THE INDIAN SCHOOL</span><span>CLASS XII · SECTION N</span><span>2026—2027</span></div>
          <div className="cover-heading">
            <p className="archive-kicker">A YEAR IN OUR OWN WORDS & PICTURES</p>
            <h1 id="cover-title">Remember<br /><em>when?</em></h1>
            <p className="cover-intro">The photographs, names and notes that bring us back to the same classroom.</p>
            <Link className="cover-cta" href="/memories" transitionTypes={["nav-forward"]}>ENTER THE YEARBOOK <span aria-hidden="true">↗</span></Link>
          </div>
          <div className="cover-collage" aria-label="A selection of published class photographs">
            {lead ? (
              <Link className="cover-photo cover-photo-main" href="/memories" transitionTypes={["nav-forward"]}>
                <Image src={`/api/media/${lead.thumbnail_path}`} alt={lead.alt_text || lead.title || "A moment from Class 12-N"} width={1200} height={900} priority unoptimized />
                {lead.title ? <span>{lead.title}</span> : null}
              </Link>
            ) : <div className="cover-photo cover-photo-main cover-photo-empty"><span>THE<br />MOMENTS<br />ARE YOURS<br />TO ADD.</span></div>}
            {supporting.map((photo, index) => (
              <Link className={`cover-photo cover-photo-small cover-photo-small-${index + 1}`} href="/memories" key={photo.id} transitionTypes={["nav-forward"]}>
                <Image src={`/api/media/${photo.thumbnail_path}`} alt={photo.alt_text || photo.title || "Class 12-N memory"} width={700} height={700} unoptimized />
              </Link>
            ))}
            <span className="collage-caption">FIG. 01 — OUR YEAR, TOGETHER</span>
          </div>
          <div className="cover-bottom"><span>MADE BY 12-N, FOR 12-N</span><a href="#yearbook-index" aria-label="Explore the yearbook sections">SCROLL TO EXPLORE ↓</a><span>BAHRAIN</span></div>
        </section>

        <section className="yearbook-index" id="yearbook-index" aria-labelledby="index-title">
          <div className="index-heading"><p className="archive-kicker">INSIDE THIS YEARBOOK</p><h2 id="index-title">The things<br />we <em>keep.</em></h2><p>Not arranged like a social feed. Kept like the pages of a book we can return to.</p></div>
          <div className="index-list">
            <Link href="/memories" className="index-entry index-entry-photo" transitionTypes={["nav-forward"]}><span className="index-number">01</span><span className="index-title">The photographs</span><span className="index-description">Trips, classrooms, celebrations and the in-between.</span><span className="index-arrow">↗</span></Link>
            <Link href="/signatures" className="index-entry index-entry-signatures" transitionTypes={["nav-forward"]}><span className="index-number">02</span><span className="index-title">The people</span><span className="index-description">Every name, in the handwriting of its owner.</span><span className="index-arrow">↗</span></Link>
            <Link href="/messages" className="index-entry index-entry-letters" transitionTypes={["nav-forward"]}><span className="index-number">03</span><span className="index-title">The letters</span><span className="index-description">Words we wanted our classmates to keep.</span><span className="index-arrow">↗</span></Link>
          </div>
        </section>

        <section className="yearbook-numbers" aria-label="Published archive totals">
          <div><strong>{photos.length.toString().padStart(2, "0")}</strong><span>FEATURED PHOTOS</span></div>
          <div><strong>{albumCount.toString().padStart(2, "0")}</strong><span>PHOTO ALBUMS</span></div>
          <div><strong>{signatureCount.toString().padStart(2, "0")}</strong><span>SIGNATURES</span></div>
          <div><strong>{messageCount.toString().padStart(2, "0")}</strong><span>CLASS LETTERS</span></div>
        </section>

        <section className="yearbook-last-note">
          <p className="archive-kicker">WHEN THE YEAR BECOMES A MEMORY</p>
          <p>We were here.<br /><em>We were together.</em></p>
          <span>CLASS 12-N · THE INDIAN SCHOOL · 2026—2027</span>
        </section>
      </main>
      <SiteFooter />
    </DirectionalTransition>
  );
}
