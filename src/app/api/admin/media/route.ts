import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { ADMIN_EMAIL } from "@/lib/admin";
import { parseBoundedFormData } from "@/lib/http/parse-bounded-form-data";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const OWNER = "Abel-Ajish";
const REPO = "class-12n-memory-photos";
const MAX_REQUEST_BYTES = 4 * 1024 * 1024;
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const MAX_THUMBNAIL_BYTES = 512 * 1024;

async function github(method: "PUT" | "DELETE", path: string, body: unknown) {
  const token = process.env.GITHUB_MEDIA_TOKEN;
  if (!token) throw new Error("Media storage is not configured.");
  return fetch("https://api.github.com/repos/" + OWNER + "/" + REPO + "/contents/" + path, {
    method,
    headers: {
      Authorization: "Bearer " + token,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
}

async function rollback(path: string, sha: string | undefined, message: string) {
  if (!sha) return;
  try {
    await github("DELETE", path, { message, sha });
  } catch {
    // The database never references this file, so a failed cleanup leaves only
    // an inaccessible orphan in the private media repository.
  }
}

async function rollbackIfUnreferenced(
  supabase: Awaited<ReturnType<typeof createClient>>,
  path: string,
  sha: string | undefined,
  message: string,
) {
  if (!sha) return;
  try {
    const [imageReference, thumbnailReference] = await Promise.all([
      supabase.from("photos").select("id").eq("image_path", path).limit(1),
      supabase.from("photos").select("id").eq("thumbnail_path", path).limit(1),
    ]);

    // On a query error, the database outcome is unknown. Preserve the file.
    if (
      imageReference.error ||
      thumbnailReference.error ||
      (imageReference.data?.length ?? 0) > 0 ||
      (thumbnailReference.data?.length ?? 0) > 0
    ) return;

    await rollback(path, sha, message);
  } catch {
    // Fail closed: never delete media unless the database proves it is unused.
  }
}

function isWebp(bytes: Uint8Array) {
  return (
    bytes.length > 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  );
}

export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Origin rejected." }, { status: 403 });
  }

  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user || !ADMIN_EMAIL || user.email?.toLowerCase() !== ADMIN_EMAIL) {
    return NextResponse.json({ error: "Unauthorised." }, { status: 401 });
  }

  const { data: admin, error: adminError } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (adminError || !admin) {
    return NextResponse.json({ error: "Unauthorised." }, { status: 403 });
  }

  const parsed = await parseBoundedFormData(request, MAX_REQUEST_BYTES);
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.status === 413 ? "Upload request is too large." : "Invalid upload request." },
      { status: parsed.status },
    );
  }

  const form = parsed.formData;
  const file = form.get("image");
  const thumbnail = form.get("thumbnail");
  const title = String(form.get("title") ?? "").trim().slice(0, 120);
  const albumId = String(form.get("albumId") ?? "");

  if (
    !(file instanceof File) ||
    !(thumbnail instanceof File) ||
    file.size > MAX_IMAGE_BYTES ||
    thumbnail.size > MAX_THUMBNAIL_BYTES ||
    file.type !== "image/webp" ||
    thumbnail.type !== "image/webp"
  ) {
    return NextResponse.json(
      { error: "Upload must be WebP (image max 3 MB; thumbnail max 512 KB)." },
      { status: 400 },
    );
  }

  const full = new Uint8Array(await file.arrayBuffer());
  const small = new Uint8Array(await thumbnail.arrayBuffer());
  if (!isWebp(full) || !isWebp(small)) {
    return NextResponse.json({ error: "Invalid WebP file." }, { status: 400 });
  }

  if (albumId) {
    const { data: album, error } = await supabase
      .from("albums")
      .select("id")
      .eq("id", albumId)
      .maybeSingle();
    if (error || !album) return NextResponse.json({ error: "Album not found." }, { status: 400 });
  }

  const id = randomUUID();
  const base = "photos/" + id;
  const fullPath = base + ".webp";
  const thumbnailPath = base + "-thumb.webp";
  let fullSha: string | undefined;
  let thumbnailSha: string | undefined;

  try {
    const originalResponse = await github("PUT", fullPath, {
      message: "Add class memory photo",
      content: Buffer.from(full).toString("base64"),
    });
    if (!originalResponse.ok) {
      return NextResponse.json({ error: "Could not save the photo to private media storage." }, { status: 502 });
    }
    const originalData = await originalResponse.json() as { content?: { sha?: string } };
    fullSha = originalData.content?.sha;

    const thumbnailResponse = await github("PUT", thumbnailPath, {
      message: "Add class memory thumbnail",
      content: Buffer.from(small).toString("base64"),
    });
    if (!thumbnailResponse.ok) {
      await rollback(fullPath, fullSha, "Rollback incomplete media upload");
      return NextResponse.json({ error: "Thumbnail upload failed; original was rolled back." }, { status: 502 });
    }
    const thumbnailData = await thumbnailResponse.json() as { content?: { sha?: string } };
    thumbnailSha = thumbnailData.content?.sha;

    const { error: insertError } = await supabase.from("photos").insert({
      id,
      album_id: albumId || null,
      title,
      image_path: fullPath,
      thumbnail_path: thumbnailPath,
      alt_text: title,
      published: false,
    });

    if (insertError) {
      await Promise.all([
        rollbackIfUnreferenced(supabase, fullPath, fullSha, "Rollback failed photo database insert"),
        rollbackIfUnreferenced(supabase, thumbnailPath, thumbnailSha, "Rollback failed photo database insert"),
      ]);
      return NextResponse.json({ error: "Database save failed; media was preserved when its reference state was uncertain." }, { status: 500 });
    }

    return NextResponse.json({ ok: true, id }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    // The database insert may have committed before the request failed.
    await Promise.all([
      rollbackIfUnreferenced(supabase, fullPath, fullSha, "Rollback interrupted photo upload"),
      rollbackIfUnreferenced(supabase, thumbnailPath, thumbnailSha, "Rollback interrupted photo upload"),
    ]);
    return NextResponse.json({ error: "Photo upload failed. Please retry." }, { status: 502 });
  }
}
