import Image from "next/image";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import DirectionalTransition from "@/components/directional-transition";
import { Header, EmptyState, SiteFooter } from "../shared";

export const dynamic = "force-dynamic";
type Album = { id: string; title: string; description: string | null };
type Photo = { id: string; title: string | null; thumbnail_path: string; alt_text: string | null };

function EmptyShell() {
  return <DirectionalTransition><Header /><main id="main-content" className="archive-page"><PageIntro /><EmptyState title="The pages are waiting." body="Albums will appear here once photos have been uploaded and published." /></main><SiteFooter /></DirectionalTransition>;
}
function PageIntro() {
  return <header className="page-intro"><div><p className="archive-kicker">02 / THE PHOTO ARCHIVE</p><h1>Little moments,<br /><em>kept forever.</em></h1><p className="page-deck">The photographs that bring the whole year back in a single glance.</p></div><span className="page-index">02<br />—<br />03</span></header>;
}

export default async function MemoriesPage() {
  if (!isSupabaseConfigured()) return <EmptyShell />;
  const supabase = await createClient();
  const { data: albumRows } = await supabase.from("albums").select("id,title,description").eq("published", true).order("created_at", { ascending: true });
  const albums = (albumRows ?? []) as Album[];
  const albumsWithPhotos = await Promise.all(albums.map(async (album) => {
    const { data: photoRows } = await supabase.from("photos").select("id,title,thumbnail_path,alt_text").eq("album_id", album.id).eq("published", true).order("sort_order");
    return { album, photos: (photoRows ?? []) as Photo[] };
  }));
  const photoCount = albumsWithPhotos.reduce((total, entry) => total + entry.photos.length, 0);

  return (
    <DirectionalTransition><Header /><main id="main-content" className="archive-page"><PageIntro />
      {albums.length > 0 ? <><div className="archive-count"><strong>{String(photoCount).padStart(2,"0")}</strong><span>PHOTOGRAPHS</span><i /> <strong>{String(albums.length).padStart(2,"0")}</strong><span>ALBUMS</span></div>
        {albumsWithPhotos.map(({ album, photos }, index) => <section className="memory-album" key={album.id} aria-labelledby={`album-${album.id}`}>
          <div className="album-heading"><span className="archive-kicker">CHAPTER {String(index + 1).padStart(2,"0")}</span><div><h2 id={`album-${album.id}`}>{album.title}</h2>{album.description ? <p>{album.description}</p> : null}</div><span className="album-photo-count">{photos.length} {photos.length === 1 ? "FRAME" : "FRAMES"}</span></div>
          {photos.length ? <div className="memory-grid">{photos.map((photo, photoIndex) => <figure className={photoIndex % 5 === 0 ? "memory-frame memory-frame-wide" : "memory-frame"} key={photo.id}><Image src={`/api/media/${photo.thumbnail_path}`} alt={photo.alt_text || photo.title || "Class memory photograph"} width={900} height={680} sizes="(max-width: 760px) 100vw, (max-width: 1100px) 50vw, 33vw" loading="lazy" unoptimized />{photo.title ? <figcaption>{photo.title}</figcaption> : null}</figure>)}</div> : <p className="album-empty">This chapter is ready for its photographs.</p>}
        </section>)}</> : <EmptyState title="The pages are waiting." body="Albums will appear here once photos have been uploaded and published." />}
    </main><SiteFooter /></DirectionalTransition>
  );
}
