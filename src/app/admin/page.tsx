import Link from "next/link";
import DirectionalTransition from "@/components/directional-transition";
import { redirect } from "next/navigation";
import { Header } from "../shared";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { ADMIN_EMAIL } from "@/lib/admin";
import {
  addMessage,
  publishMessage,
  signOut,
  addAlbum,
  publishAlbum,
  publishPhoto,
  addStudent,
  publishSignature,
  deleteStudent,
  deleteSignature,
  deletePhoto,
  deleteMessage,
  deleteAlbum,
  retryMediaCleanup,
} from "./actions";
import PhotoUploader from "./photo-uploader";
import SignatureUploader from "./signature-uploader";
import PasskeyManager from "./passkey-manager";
import DeleteButton from "./delete-button";

function PublishForm({
  action,
  id,
  published,
}: {
  action: (formData: FormData) => void | Promise<void>;
  id: string;
  published: boolean;
}) {
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="published" value={String(!published)} />
      <button type="submit" className="quiet-button">
        {published ? "Unpublish" : "Publish"}
      </button>
    </form>
  );
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string; cleanup?: string }>;
}) {
  if (!isSupabaseConfigured()) redirect("/login");
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (!ADMIN_EMAIL || user.email?.toLowerCase() !== ADMIN_EMAIL) {
    await supabase.auth.signOut();
    redirect("/login");
  }
  const { data: admin } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!admin) {
    return (
      <DirectionalTransition>
      <main id="main-content">
        <Header />
        <section className="admin-shell">
          <h1>Access <em>pending.</em></h1>
          <p>This email has not been added to the administrator allowlist.</p>
        </section>
      </main>
      </DirectionalTransition>
    );
  }

  const [{ data: messages }, { data: albums }, { data: photos }, { data: students }, { data: signatures }, { data: cleanupQueue }] =
    await Promise.all([
      supabase.from("messages").select("id,author_name,body,published,created_at").order("created_at", { ascending: false }).limit(50),
      supabase.from("albums").select("id,title,description,published").order("created_at", { ascending: false }),
      supabase.from("photos").select("id,title,image_path,published").order("created_at", { ascending: false }).limit(100),
      supabase.from("students").select("id,display_name,sort_order").order("sort_order"),
      supabase.from("signatures").select("id,student_id,published,students(display_name)").order("created_at", { ascending: false }),
      supabase.from("media_cleanup_queue").select("id,path,attempts,last_error").order("created_at", { ascending: true }).limit(50),
    ]);
  const state = await searchParams;

  return (
    <DirectionalTransition>
    <main id="main-content">
      <Header />
      <section className="admin-shell admin-dashboard" aria-labelledby="page-title">
        <div className="admin-title">
          <div>
            <p className="eyebrow">Admin</p>
            <h1 id="page-title">Dashboard<span className="accent">.</span></h1>
            <p>Signed in as {user.email}</p>
          </div>
          <form action={signOut}>
            <button type="submit" className="quiet-button">Sign out</button>
          </form>
        </div>

        <PasskeyManager />

        {state.saved ? <p className="notice" role="status">{state.saved === "deleted" ? "The selected record was deleted." : "Changes saved successfully."}</p> : null}
        {state.cleanup === "attention" ? (
          <p className="notice" role="status">Private media cleanup is pending. The file is queued below for a retry.</p>
        ) : null}
        {state.cleanup === "complete" ? (
          <p className="notice" role="status">Private media cleanup completed.</p>
        ) : null}
        {state.error === "album-has-photos" ? (
          <p className="notice" role="alert">
            This album still contains photos. Delete those photos first, then delete the empty album. This prevents unpublished photos from becoming publicly accessible.
          </p>
        ) : null}
        {state.error === "student-has-signature" ? (
          <p className="notice" role="alert">Delete this student signature first, then remove the student from the roster.</p>
        ) : null}
        {state.error === "cleanup" ? (
          <p className="notice" role="alert">The cleanup queue is unavailable. No content was deleted. Apply the new Supabase migration before trying again.</p>
        ) : null}
        {state.error && state.error !== "album-has-photos" && state.error !== "student-has-signature" && state.error !== "cleanup" ? (
          <p className="notice" role="alert">Could not complete that action. Check the item and try again.</p>
        ) : null}

        <div className="admin-grid">
          <section className="admin-panel" aria-labelledby="roster-title">
            <p className="eyebrow">01 · Class roster</p>
            <h2 id="roster-title">Add a student</h2>
            <form action={addStudent} className="admin-form" autoComplete="off">
              <label htmlFor="student-name">Student name</label>
              <input id="student-name" name="display_name" maxLength={80} required autoComplete="off" />
              <label htmlFor="student-order">Position (1–39)</label>
              <input id="student-order" name="sort_order" type="number" min="1" max="39" inputMode="numeric" required autoComplete="off" />
              <button type="submit">Add to roster</button>
            </form>
            <p>{students?.length ?? 0} of 39 students added.</p>
            {(students ?? []).map((student) => (
              <article className="message-row" key={student.id}>
                <div><b>{student.display_name}</b><small>Position {student.sort_order}</small></div>
                <DeleteButton action={deleteStudent} id={student.id} confirmation={`Delete ${student.display_name} from the roster? Remove their signature first if one is attached.`} />
              </article>
            ))}
          </section>

          <section className="admin-panel" aria-labelledby="signatures-title">
            <p className="eyebrow">02 · Signature wall</p>
            <h2 id="signatures-title">Upload signature</h2>
            <p>Only safe SVG elements and attributes are accepted.</p>
            <SignatureUploader
              students={(students ?? []).map((s) => ({ id: s.id, display_name: s.display_name }))}
            />
            {(signatures ?? []).map((s) => (
              <article className="message-row" key={s.id}>
                <div>
                  <b>{(s.students as unknown as { display_name: string })?.display_name}</b>
                  <small>{s.published ? "Published" : "Draft"}</small>
                </div>
                <div className="admin-actions">
                  <PublishForm action={publishSignature} id={s.id} published={s.published} />
                  <DeleteButton action={deleteSignature} id={s.id} confirmation="Remove this signature from the class site? Private storage cleanup is best-effort; an old private file may remain." />
                </div>
              </article>
            ))}
          </section>

          <section className="admin-panel" aria-labelledby="messages-title">
            <p className="eyebrow">03 · Class messages</p>
            <h2 id="messages-title">Add a message</h2>
            <form action={addMessage} className="admin-form" autoComplete="off">
              <label htmlFor="message-author">Display name</label>
              <input id="message-author" name="author" maxLength={80} placeholder="A classmate" autoComplete="off" />
              <label htmlFor="message-body">Message</label>
              <textarea id="message-body" name="body" rows={5} maxLength={1200} required placeholder="A note to the class…" autoComplete="off" />
              <button type="submit">Save as draft</button>
            </form>
          </section>

          <section className="admin-panel" aria-labelledby="albums-title">
            <p className="eyebrow">04 · Albums</p>
            <h2 id="albums-title">Create an album</h2>
            <form action={addAlbum} className="admin-form" autoComplete="off">
              <label htmlFor="album-title">Album title</label>
              <input id="album-title" name="title" maxLength={100} required autoComplete="off" />
              <label htmlFor="album-description">Description</label>
              <textarea id="album-description" name="description" rows={2} maxLength={500} autoComplete="off" />
              <button type="submit">Create draft album</button>
            </form>
            {(albums ?? []).map((a) => (
              <article className="message-row" key={a.id}>
                <div>
                  <b>{a.title}</b>
                  <small>{a.published ? "Published" : "Draft"}</small>
                </div>
                <div className="admin-actions">
                  <PublishForm action={publishAlbum} id={a.id} published={a.published} />
                  <DeleteButton action={deleteAlbum} id={a.id} confirmation={`Delete album “${a.title}”? Albums containing photos cannot be deleted.`} />
                </div>
              </article>
            ))}
          </section>

          <section className="admin-panel" aria-labelledby="photos-title">
            <p className="eyebrow">05 · Photo upload</p>
            <h2 id="photos-title">Upload a photo</h2>
            <p>Images are converted to WebP before upload. New photos stay unpublished until reviewed.</p>
            <PhotoUploader albums={(albums ?? []).map((a) => ({ id: a.id, title: a.title }))} />
          </section>

          <section className="admin-panel" aria-labelledby="publishing-title">
            <p className="eyebrow">06 · Publishing</p>
            <h2 id="publishing-title">Review content</h2>
            <h3>Messages</h3>
            {(messages ?? []).map((m) => (
              <article className="message-row" key={m.id}>
                <div>
                  <b>{m.author_name}</b>
                  <p>{m.body}</p>
                  <small>{m.published ? "Published" : "Draft"}</small>
                </div>
                <div className="admin-actions">
                  <PublishForm action={publishMessage} id={m.id} published={m.published} />
                  <DeleteButton action={deleteMessage} id={m.id} confirmation="Delete this message permanently?" />
                </div>
              </article>
            ))}
            <h3>Photos</h3>
            {(photos ?? []).map((ph) => (
              <article className="message-row" key={ph.id}>
                <div>
                  <b>{ph.title || "Untitled photo"}</b>
                  <small>{ph.published ? "Published" : "Draft"}</small>
                </div>
                <div className="admin-actions">
                  <PublishForm action={publishPhoto} id={ph.id} published={ph.published} />
                  <DeleteButton action={deletePhoto} id={ph.id} confirmation={`Delete “${ph.title || "Untitled photo"}” from the class site? Private storage cleanup is best-effort; files may remain if cleanup cannot be confirmed.`} />
                </div>
              </article>
            ))}
          </section>
        </div>

        {(cleanupQueue ?? []).length > 0 ? (
          <section className="admin-panel" aria-labelledby="cleanup-title">
            <p className="eyebrow">07 · Storage maintenance</p>
            <h2 id="cleanup-title">Pending private-file cleanup</h2>
            <p>Retry removes files from the current private repository version; Git history may still retain earlier copies.</p>
            {(cleanupQueue ?? []).map((item) => (
              <article className="message-row" key={item.id}>
                <div><b>{item.path}</b><small>{item.attempts} attempts · {item.last_error || "Cleanup pending"}</small></div>
                <form action={retryMediaCleanup}>
                  <input type="hidden" name="id" value={item.id} />
                  <button type="submit" className="quiet-button">Retry cleanup</button>
                </form>
              </article>
            ))}
          </section>
        ) : null}
        <p className="admin-footnote">
          Public visitors can only read published content. No public upload, comments, likes, or sign-up are enabled.
        </p>
        <Link className="back" href="/" transitionTypes={["nav-back"]}>
          <span aria-hidden="true">←</span> View public site
        </Link>
      </section>
    </main>
    </DirectionalTransition>
  );
}
