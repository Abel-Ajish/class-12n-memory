import Image from "next/image";
import { ViewTransition } from "react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import DirectionalTransition from "@/components/directional-transition";
import { Header, EmptyState, SiteFooter } from "../shared";

export const dynamic = "force-dynamic";

type Album = { id: string; title: string; description: string | null };
type Photo = {
  id: string;
  title: string | null;
  thumbnail_path: string;
  alt_text: string | null;
};

function EmptyShell() {
  return (
    <DirectionalTransition>
      <Header />
      <main id="main-content">
        <section className="collection" aria-labelledby="page-title">
          <p className="eyebrow">Photos from the year</p>
          <h1 id="page-title" className="page-heading">Memories<span className="accent">.</span></h1>
          <EmptyState
            title="Nothing here yet."
            body="Albums will appear here once photos have been uploaded and published."
          />
        </section>
      </main>
      <SiteFooter />
    </DirectionalTransition>
  );
}

export default async function MemoriesPage() {
  if (!isSupabaseConfigured()) return <EmptyShell />;
  const supabase = await createClient();
  const { data: albumRows } = await supabase
    .from("albums")
    .select("id,title,description")
    .eq("published", true)
    .order("created_at", { ascending: true });
  const albums = (albumRows ?? []) as Album[];

  // Independent per-album queries run in parallel (no waterfall).
  const albumsWithPhotos = await Promise.all(
    albums.map(async (album) => {
      const { data: photoRows } = await supabase
        .from("photos")
        .select("id,title,thumbnail_path,alt_text")
        .eq("album_id", album.id)
        .eq("published", true)
        .order("sort_order");
      return { album, photos: (photoRows ?? []) as Photo[] };
    }),
  );
  const photoCount = albumsWithPhotos.reduce((total, entry) => total + entry.photos.length, 0);

  return (
    <DirectionalTransition>
      <Header />
      <main id="main-content">
        <section className="collection" aria-labelledby="page-title">
          <p className="eyebrow">Photos from the year</p>
          <h1 id="page-title" className="page-heading">Memories<span className="accent">.</span></h1>
          {albums.length > 0 ? (
            <>
              <p className="count-line" role="status">
                {photoCount} {photoCount === 1 ? "photo" : "photos"} in {albums.length}{" "}
                {albums.length === 1 ? "album" : "albums"}
              </p>
              <div>
                {albumsWithPhotos.map(({ album, photos }) => (
                  <section className="album-block" key={album.id} aria-labelledby={`album-${album.id}`}>
                    <h2 id={`album-${album.id}`}>{album.title}</h2>
                    {album.description ? <p>{album.description}</p> : null}
                    <div className="photo-grid">
                      {photos.map((photo) => (
                        <ViewTransition key={photo.id}>
                          <figure>
                            <Image
                              src={`/api/media/${photo.thumbnail_path}`}
                              alt={photo.alt_text || photo.title || "Class memory photograph"}
                              width={600}
                              height={450}
                              sizes="(max-width: 760px) 45vw, 30vw"
                              loading="lazy"
                              unoptimized
                            />
                            {photo.title ? <figcaption>{photo.title}</figcaption> : null}
                          </figure>
                        </ViewTransition>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </>
          ) : (
            <EmptyState
              title="Nothing here yet."
              body="Albums will appear here once photos have been uploaded and published."
            />
          )}
        </section>
      </main>
      <SiteFooter />
    </DirectionalTransition>
  );
}
