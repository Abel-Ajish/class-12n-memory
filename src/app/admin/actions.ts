"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {ADMIN_EMAIL} from "@/lib/admin";
async function adminClient(){const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user||!ADMIN_EMAIL||user.email?.toLowerCase()!==ADMIN_EMAIL)return null;const {data}=await supabase.from("admin_users").select("user_id").eq("user_id",user.id).maybeSingle();return data?supabase:null;}
export async function addStudent(formData:FormData){const supabase=await adminClient();if(!supabase)redirect("/login");const display_name=String(formData.get("display_name")??"").trim(),sort_order=Number(formData.get("sort_order"));if(display_name.length<1||display_name.length>80||!Number.isInteger(sort_order)||sort_order<1||sort_order>39)redirect("/admin?error=student");const {error}=await supabase.from("students").insert({display_name,sort_order});if(error)redirect("/admin?error=save");revalidatePath("/admin");revalidatePath("/signatures");redirect("/admin?saved=student");}
export async function publishSignature(formData:FormData){const supabase=await adminClient();if(!supabase)redirect("/login");const id=String(formData.get("id")??""),published=String(formData.get("published"))==="true";const {error}=await supabase.from("signatures").update({published}).eq("id",id);if(error)redirect("/admin?error=update");revalidatePath("/signatures");revalidatePath("/admin");redirect("/admin?saved=updated");}
export async function addMessage(formData:FormData){const supabase=await adminClient();if(!supabase)redirect("/login");const author=String(formData.get("author")??"A classmate").trim().slice(0,80),body=String(formData.get("body")??"").trim();if(!body||body.length>1200)redirect("/admin?error=message");const {error}=await supabase.from("messages").insert({author_name:author||"A classmate",body,published:false});if(error)redirect("/admin?error=save");revalidatePath("/messages");revalidatePath("/admin");redirect("/admin?saved=message");}
export async function publishMessage(formData:FormData){const supabase=await adminClient();if(!supabase)redirect("/login");const id=String(formData.get("id")??""),published=String(formData.get("published"))==="true";const {error}=await supabase.from("messages").update({published}).eq("id",id);if(error)redirect("/admin?error=update");revalidatePath("/messages");revalidatePath("/admin");redirect("/admin?saved=updated");}
export async function addAlbum(formData:FormData){const supabase=await adminClient();if(!supabase)redirect("/login");const title=String(formData.get("title")??"").trim(),description=String(formData.get("description")??"").trim();if(title.length<1||title.length>100)redirect("/admin?error=album");const {error}=await supabase.from("albums").insert({title,description,published:false});if(error)redirect("/admin?error=save");revalidatePath("/memories");redirect("/admin?saved=album");}
export async function publishAlbum(formData:FormData){const supabase=await adminClient();if(!supabase)redirect("/login");const id=String(formData.get("id")??""),published=String(formData.get("published"))==="true";const {error}=await supabase.from("albums").update({published}).eq("id",id);if(error)redirect("/admin?error=update");revalidatePath("/memories");revalidatePath("/admin");redirect("/admin?saved=updated");}
export async function publishPhoto(formData:FormData){const supabase=await adminClient();if(!supabase)redirect("/login");const id=String(formData.get("id")??""),published=String(formData.get("published"))==="true";const {error}=await supabase.from("photos").update({published}).eq("id",id);if(error)redirect("/admin?error=update");revalidatePath("/memories");revalidatePath("/admin");redirect("/admin?saved=updated");}
export async function signOut(){const supabase=await createClient();await supabase.auth.signOut();redirect("/");}

const MEDIA_OWNER = "Abel-Ajish";
const MEDIA_REPO = "class-12n-memory-photos";

type MediaCleanupResult = "deleted" | "already-missing" | "retained" | "failed";

async function deletePrivateMediaIfUnreferenced(
  supabase: Awaited<ReturnType<typeof createClient>>,
  path: string,
): Promise<MediaCleanupResult> {
  const token = process.env.GITHUB_MEDIA_TOKEN;
  const isPhoto = /^photos\/[0-9a-f-]{36}(?:-thumb)?\.webp$/i.test(path);
  const isSignature = /^signatures\/[0-9a-f-]{36}-[0-9a-f-]{36}\.svg$/i.test(path);
  if (!token || (!isPhoto && !isSignature)) return "retained";

  try {
    if (isPhoto) {
      const [image, thumbnail] = await Promise.all([
        supabase.from("photos").select("id").eq("image_path", path).limit(1),
        supabase.from("photos").select("id").eq("thumbnail_path", path).limit(1),
      ]);
      if (image.error || thumbnail.error) return "failed";
      if (image.data?.length || thumbnail.data?.length) return "retained";
    } else {
      const { data, error } = await supabase
        .from("signatures")
        .select("id")
        .eq("svg_path", path)
        .limit(1);
      if (error) return "failed";
      if (data?.length) return "retained";
    }

    const encodedPath = path.split("/").map(encodeURIComponent).join("/");
    const url = "https://api.github.com/repos/" + MEDIA_OWNER + "/" + MEDIA_REPO + "/contents/" + encodedPath;
    const headers = {
      Authorization: "Bearer " + token,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    };
    const existing = await fetch(url, {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (existing.status === 404) return "already-missing";
    if (!existing.ok) return "failed";
    const file = await existing.json() as { sha?: string };
    if (!file.sha) return "failed";

    const removed = await fetch(url, {
      method: "DELETE",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Remove deleted class memory media", sha: file.sha }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (removed.status === 404) return "already-missing";
    return removed.ok ? "deleted" : "failed";
  } catch {
    return "failed";
  }
}

async function queueAndCleanupPrivateMedia(
  supabase: Awaited<ReturnType<typeof createClient>>,
  path: string,
): Promise<MediaCleanupResult> {
  const { error: queueError } = await supabase
    .from("media_cleanup_queue")
    .upsert({ path }, { onConflict: "path" });
  if (queueError) return "failed";

  const result = await deletePrivateMediaIfUnreferenced(supabase, path);
  if (result === "deleted" || result === "already-missing") {
    const { error } = await supabase.from("media_cleanup_queue").delete().eq("path", path);
    if (error) return "failed";
  } else {
    const { data } = await supabase.from("media_cleanup_queue").select("attempts").eq("path", path).maybeSingle();
    await supabase.from("media_cleanup_queue").update({
      attempts: (data?.attempts ?? 0) + 1,
      last_error: result === "retained" ? "File is still referenced or cleanup is not configured." : "Storage cleanup failed; retry required.",
      updated_at: new Date().toISOString(),
    }).eq("path", path);
  }
  return result;
}

export async function retryMediaCleanup(formData: FormData) {
  const supabase = await adminClient();
  if (!supabase) redirect("/login");
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) redirect("/admin?error=cleanup");
  const { data: item, error } = await supabase
    .from("media_cleanup_queue").select("path").eq("id", id).maybeSingle();
  if (error || !item) redirect("/admin?error=cleanup");
  const result = await deletePrivateMediaIfUnreferenced(supabase, item.path);
  if (result === "deleted" || result === "already-missing") {
    const { error: deleteError } = await supabase.from("media_cleanup_queue").delete().eq("id", id);
    if (deleteError) redirect("/admin?error=cleanup");
  } else {
    const { data: current } = await supabase.from("media_cleanup_queue").select("attempts").eq("id", id).maybeSingle();
    await supabase.from("media_cleanup_queue").update({
      attempts: (current?.attempts ?? 0) + 1,
      last_error: result === "retained" ? "File is still referenced or cleanup is not configured." : "Storage cleanup failed; retry required.",
      updated_at: new Date().toISOString(),
    }).eq("id", id);
  }
  revalidatePath("/admin");
  redirect("/admin?cleanup=" + (result === "deleted" || result === "already-missing" ? "complete" : "attention"));
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function deleteStudent(formData: FormData) {
  const supabase = await adminClient();
  if (!supabase) redirect("/login");
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) redirect("/admin?error=delete");

  const { data: deletionResult, error } = await supabase.rpc("delete_student_if_no_signature", {
    p_student_id: id,
  });
  if (error) redirect("/admin?error=delete");
  if (deletionResult === "signature_exists") redirect("/admin?error=student-has-signature");
  if (deletionResult !== "deleted") redirect("/admin?error=delete");

  // Student deletion cascades the signature row. Do not delete a path captured before
  // that cascade: a concurrent signature replacement could make it stale.
  revalidatePath("/admin");
  revalidatePath("/signatures");
  redirect("/admin?saved=deleted");
}

export async function deleteSignature(formData: FormData) {
  const supabase = await adminClient();
  if (!supabase) redirect("/login");
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) redirect("/admin?error=delete");

  const { data: signature, error: lookupError } = await supabase
    .from("signatures").select("svg_path").eq("id", id).maybeSingle();
  if (lookupError || !signature) redirect("/admin?error=delete");

  const { error: queueError } = await supabase.from("media_cleanup_queue").upsert(
    { path: signature.svg_path },
    { onConflict: "path" },
  );
  if (queueError) redirect("/admin?error=cleanup");

  const { data: deleted, error } = await supabase
    .from("signatures").delete().eq("id", id).eq("svg_path", signature.svg_path).select("id").maybeSingle();
  if (error || !deleted) {
    await supabase.from("media_cleanup_queue").delete().eq("path", signature.svg_path);
    redirect("/admin?error=delete");
  }

  const cleanup = await queueAndCleanupPrivateMedia(supabase, signature.svg_path);
  revalidatePath("/admin");
  revalidatePath("/signatures");
  redirect("/admin?saved=deleted" + (cleanup === "deleted" || cleanup === "already-missing" ? "" : "&cleanup=attention"));
}

export async function deletePhoto(formData: FormData) {
  const supabase = await adminClient();
  if (!supabase) redirect("/login");
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) redirect("/admin?error=delete");

  const { data: photo, error: lookupError } = await supabase
    .from("photos").select("image_path,thumbnail_path").eq("id", id).maybeSingle();
  if (lookupError || !photo) redirect("/admin?error=delete");

  const { error: queueError } = await supabase.from("media_cleanup_queue").upsert(
    [{ path: photo.image_path }, { path: photo.thumbnail_path }],
    { onConflict: "path" },
  );
  if (queueError) redirect("/admin?error=cleanup");

  const { data: deleted, error } = await supabase
    .from("photos").delete().eq("id", id).select("id").maybeSingle();
  if (error || !deleted) {
    await supabase.from("media_cleanup_queue").delete().in("path", [photo.image_path, photo.thumbnail_path]);
    redirect("/admin?error=delete");
  }

  const cleanupResults = await Promise.all([
    queueAndCleanupPrivateMedia(supabase, photo.image_path),
    queueAndCleanupPrivateMedia(supabase, photo.thumbnail_path),
  ]);
  const cleanupIncomplete = cleanupResults.some((result) => result !== "deleted" && result !== "already-missing");
  revalidatePath("/admin");
  revalidatePath("/memories");
  redirect("/admin?saved=deleted" + (cleanupIncomplete ? "&cleanup=attention" : ""));
}

export async function deleteMessage(formData: FormData) {
  const supabase = await adminClient();
  if (!supabase) redirect("/login");
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) redirect("/admin?error=delete");
  const { data: deleted, error } = await supabase
    .from("messages").delete().eq("id", id).select("id").maybeSingle();
  if (error || !deleted) redirect("/admin?error=delete");
  revalidatePath("/admin");
  revalidatePath("/messages");
  redirect("/admin?saved=deleted");
}

export async function deleteAlbum(formData: FormData) {
  const supabase = await adminClient();
  if (!supabase) redirect("/login");
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) redirect("/admin?error=delete");

  // Never detach photos from an unpublished album: that would remove the album's
  // publication gate and could make draft photos publicly readable.
  const { count, error: countError } = await supabase
    .from("photos")
    .select("id", { count: "exact", head: true })
    .eq("album_id", id);
  if (countError) redirect("/admin?error=delete");
  if ((count ?? 0) > 0) redirect("/admin?error=album-has-photos");

  const { data: deleted, error } = await supabase
    .from("albums").delete().eq("id", id).select("id").maybeSingle();
  if (error || !deleted) redirect("/admin?error=delete");
  revalidatePath("/admin");
  revalidatePath("/memories");
  redirect("/admin?saved=deleted");
}
