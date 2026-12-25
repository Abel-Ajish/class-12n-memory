import Image from "next/image";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import DirectionalTransition from "@/components/directional-transition";
import { Header, EmptyState, SiteFooter } from "../shared";

export const dynamic = "force-dynamic";
type Album = { id: string; title: string; description: string | null };
type Photo = { id: string; title: string | null; thumbnail_path: string; alt_text: string | null };

function PageIntro({ albumCount, photoCount }: { albumCount: number; photoCount: number }) {
  return <header className="archive-masthead">
    <div><p className="archive-kicker">THE YEARBOOK / CHAPTER 01</p><h1>Life in<br /><em>frames.</em></h1><p className="archive-deck">The ordinary days, the big days, and all the little things in between. Browse the year one album at a time.</p></div>
    <aside className="masthead-index"><strong>{String(photoCount).padStart(2, "0")}</strong><span>PHOTOGRAPHS</span><i /><strong>{String(albumCount).padStart(2, "0")}</strong><span>ALBUMS</span></aside>
  </header>;
}

export default async function MemoriesPage() {
  if (!isSupabaseConfigured()) return <DirectionalTransition><Header /><main id="main-content" className="archive-page"><PageIntro albumCount={0} photoCount={0} /><EmptyState title="The album is waiting." body="Published photo albums will appear here once they have been added." /></main><SiteFooter /></DirectionalTransition>;
  const supabase = await createClient();
  const { data: albumRows } = await supabase.from("albums").select("id,title,description").eq("published", true).order("created_at", { ascending: true });
  const albums = (albumRows ?? []) as Album[];
  const albumsWithPhotos = await Promise.all(albums.map(async (album) => {
    const { data: photoRows } = await supabase.from("photos").select("id,title,thumbnail_path,alt_text").eq("album_id", album.id).eq("published", true).order("sort_order");
    return { album, photos: (photoRows ?? []) as Photo[] };
  }));
  const photoCount = albumsWithPhotos.reduce((total, entry) => total + entry.photos.length, 0);

  return <DirectionalTransition><Header /><main id="main-content" className="archive-page memories-archive">
    <PageIntro albumCount={albums.length} photoCount={photoCount} />
    {albums.length ? <nav className="chapter-index" aria-label="Photo album chapters"><span>JUMP TO A CHAPTER</span>{albums.map((album, index) => <a key={album.id} href={`#album-${album.id}`}>{String(index + 1).padStart(2, "0")} / {album.title}</a>)}</nav> : null}
    {albums.length ? albumsWithPhotos.map(({ album, photos }, index) => <section className="photo-chapter" id={`album-${album.id}`} key={album.id} aria-labelledby={`album-title-${album.id}`}>
      <header className="chapter-heading"><span className="archive-kicker">CHAPTER {String(index + 1).padStart(2, "0")}</span><div><h2 id={`album-title-${album.id}`}>{album.title}</h2>{album.description ? <p>{album.description}</p> : null}</div><span className="chapter-count">{String(photos.length).padStart(2, "0")} FRAMES</span></header>
      {photos.length ? <div className="photo-story-grid">{photos.map((photo, photoIndex) => <figure className={photoIndex % 7 === 0 ? "story-photo story-photo-featured" : "story-photo"} key={photo.id}><Image src={`/api/media/${photo.thumbnail_path}`} alt={photo.alt_text || photo.title || "Class 12-N photograph"} width={1100} height={850} sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw" loading="lazy" unoptimized />{photo.title ? <figcaption>{photo.title}</figcaption> : null}</figure>)}</div> : <p className="chapter-empty">This chapter is ready for its photographs.</p>}
    </section>) : <EmptyState title="The album is waiting." body="Published photo albums will appear here once they have been added." />}
  </main><SiteFooter /></DirectionalTransition>;
}
