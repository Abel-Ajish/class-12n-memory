import { NextRequest, NextResponse } from "next/server";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

export const runtime = "nodejs";

const OWNER = "Abel-Ajish";
const REPO = "class-12n-memory-photos";
const UUID = "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}";
const MEDIA_PATH = new RegExp(
  "^(?:photos/" + UUID + "(?:-thumb)?\\.webp|signatures/" + UUID + "-" + UUID + "\\.svg)$",
);

function mediaError(message: string, status: number) {
  return new NextResponse(message, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}

async function readBoundedResponse(response: Response, maxBytes: number): Promise<Uint8Array | null> {
  const declaredLength = response.headers.get("content-length");
  if (declaredLength !== null) {
    if (!/^\d+$/.test(declaredLength) || Number(declaredLength) > maxBytes) {
      await response.body?.cancel().catch(() => undefined);
      return null;
    }
  }

  const reader = response.body?.getReader();
  if (!reader) return null;

  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return null;
      }
      chunks.push(value);
    }
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }

  if (total === 0) return null;

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const path = (await params).path.join("/");
  if (!MEDIA_PATH.test(path)) {
    return mediaError("Not found", 404);
  }
  if (!isSupabaseConfigured()) {
    return mediaError("Media unavailable", 503);
  }

  const supabase = await createClient();
  const [photoResult, thumbnailResult, signatureResult] = await Promise.all([
    supabase
      .from("photos")
      .select("id,album_id")
      .eq("image_path", path)
      .eq("published", true)
      .maybeSingle(),
    supabase
      .from("photos")
      .select("id,album_id")
      .eq("thumbnail_path", path)
      .eq("published", true)
      .maybeSingle(),
    supabase
      .from("signatures")
      .select("id")
      .eq("svg_path", path)
      .eq("published", true)
      .maybeSingle(),
  ]);

  // Fail closed on database errors. A missing row is not an error.
  if (photoResult.error || thumbnailResult.error || signatureResult.error) {
    return mediaError("Media unavailable", 503);
  }

  const photo = photoResult.data;
  const thumbnail = thumbnailResult.data;
  let allowed = !!signatureResult.data;

  for (const item of [photo, thumbnail]) {
    if (!item) continue;
    if (!item.album_id) {
      allowed = true;
      continue;
    }

    const { data: album, error } = await supabase
      .from("albums")
      .select("id")
      .eq("id", item.album_id)
      .eq("published", true)
      .maybeSingle();
    if (error) {
      return mediaError("Media unavailable", 503);
    }
    if (album) allowed = true;
  }

  if (!allowed) {
    return mediaError("Not found", 404);
  }

  const token = process.env.GITHUB_MEDIA_TOKEN;
  if (!token) {
    return mediaError("Media unavailable", 503);
  }

  const encodedPath = path.split("/").map(encodeURIComponent).join("/");
  let upstream: Response;
  try {
    upstream = await fetch(
      "https://api.github.com/repos/" + OWNER + "/" + REPO + "/contents/" + encodedPath,
      {
        headers: {
          Authorization: "Bearer " + token,
          Accept: "application/vnd.github.raw+json",
          "X-GitHub-Api-Version": "2022-11-28",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(12000),
      },
    );
  } catch {
    return mediaError("Media unavailable", 502);
  }

  if (!upstream.ok) {
    await upstream.body?.cancel().catch(() => undefined);
    return mediaError("Media unavailable", 502);
  }

  const isSvg = path.endsWith(".svg");
  const bytes = await readBoundedResponse(upstream, isSvg ? 256 * 1024 : 3 * 1024 * 1024);
  if (!bytes) {
    return mediaError("Media unavailable", 502);
  }

  return new NextResponse(Buffer.from(bytes), {
    headers: {
      "Content-Type": isSvg ? "image/svg+xml" : "image/webp",
      "Content-Length": String(bytes.byteLength),
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
