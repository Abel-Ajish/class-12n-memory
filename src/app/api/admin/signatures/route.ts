import { NextRequest, NextResponse } from "next/server";
import { DOMParser, XMLSerializer, type Node as XmlNode, type Element as XmlElement } from "@xmldom/xmldom";
import { randomUUID } from "node:crypto";
import { ADMIN_EMAIL } from "@/lib/admin";
import { parseBoundedFormData } from "@/lib/http/parse-bounded-form-data";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const MAX_REQUEST_BYTES = 320 * 1024;
const allowedTags = new Set(["svg", "g", "path", "circle", "rect", "line", "polyline", "polygon", "ellipse"]);
const allowedAttrs = new Set([
  "xmlns", "viewBox", "width", "height", "d", "fill", "stroke", "stroke-width",
  "stroke-linecap", "stroke-linejoin", "stroke-miterlimit", "opacity", "cx", "cy",
  "r", "rx", "ry", "x", "y", "x1", "x2", "y1", "y2", "points", "transform",
]);

function cleanSvg(input: string) {
  if (
    input.length > 250000 ||
    /<!DOCTYPE|<!ENTITY|<\?xml|<script|foreignObject|javascript:|data:|https?:|url\s*\(/i.test(input)
  ) {
    throw new Error("SVG contains unsupported content.");
  }

  const doc = new DOMParser({
    errorHandler: (level) => {
      if (level !== "warning") throw new Error("Malformed SVG.");
    },
  }).parseFromString(input, "image/svg+xml");

  const root = doc.documentElement;
  if (!root || root.tagName !== "svg") throw new Error("File must contain one SVG root.");

  let nodeCount = 0;
  function walk(node: XmlNode, depth = 0) {
    nodeCount += 1;
    if (nodeCount > 4000 || depth > 32) throw new Error("SVG is too complex.");

    if (node.nodeType === 1) {
      const element = node as XmlElement;
      if (!allowedTags.has(element.tagName)) throw new Error("Unsupported SVG element.");

      for (let i = 0; i < element.attributes.length; i++) {
        const attribute = element.attributes.item(i)!;
        if (!allowedAttrs.has(attribute.name) || /^on/i.test(attribute.name)) {
          throw new Error("Unsupported SVG attribute.");
        }

        const value = attribute.value;
        if (attribute.name === "d" && !/^[MmZzLlHhVvCcSsQqTtAa0-9.,+\-\s]*$/.test(value)) {
          throw new Error("Invalid SVG path.");
        }
        if (
          ["width", "height", "stroke-width", "opacity", "cx", "cy", "r", "rx", "ry", "x", "y", "x1", "x2", "y1", "y2"].includes(attribute.name) &&
          !/^[0-9.]+$/.test(value)
        ) {
          throw new Error("Invalid SVG measurement.");
        }
        if (
          ["width", "height"].includes(attribute.name) &&
          Number(value) > 4096
        ) {
          throw new Error("SVG dimensions are too large.");
        }
        if (["fill", "stroke"].includes(attribute.name) && !/^(none|currentColor|#[0-9a-fA-F]{3,8}|[a-zA-Z]{1,20})$/.test(value)) {
          throw new Error("Invalid SVG colour.");
        }
        if (attribute.name === "viewBox") {
          if (!/^[0-9.,\s+-]+$/.test(value)) throw new Error("Invalid SVG viewBox.");
          const dimensions = value.trim().split(/[\s,]+/).map(Number);
          if (dimensions.length !== 4 || dimensions[2] <= 0 || dimensions[3] <= 0 || dimensions[2] > 4096 || dimensions[3] > 4096) {
            throw new Error("Invalid SVG viewBox dimensions.");
          }
        }
        if (attribute.name === "xmlns" && value !== "http://www.w3.org/2000/svg") {
          throw new Error("Invalid SVG namespace.");
        }
        if (attribute.name === "transform" && !/^[a-zA-Z0-9(),.\s+-]+$/.test(value)) {
          throw new Error("Invalid SVG transform.");
        }
      }
    } else if (node.nodeType === 3) {
      if ((node.nodeValue || "").trim()) throw new Error("Unexpected SVG text.");
    } else {
      throw new Error("Unsupported SVG node.");
    }

    for (let child = node.firstChild; child; child = child.nextSibling) {
      walk(child, depth + 1);
    }
  }

  walk(root);
  return new XMLSerializer().serializeToString(doc);
}

async function deletePrivateFile(path: string, sha: string | undefined) {
  const token = process.env.GITHUB_MEDIA_TOKEN;
  if (!token || !sha) return;
  try {
    await fetch("https://api.github.com/repos/Abel-Ajish/class-12n-memory-photos/contents/" + path, {
      method: "DELETE",
      headers: {
        Authorization: "Bearer " + token,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ message: "Rollback failed signature database insert", sha }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    // The database never references this file, so a failed cleanup leaves only
    // an inaccessible orphan in the private media repository.
  }
}

async function deleteUnreferencedPrivateFile(
  path: string,
  studentId: string,
  supabase: Awaited<ReturnType<typeof createClient>>,
) {
  const token = process.env.GITHUB_MEDIA_TOKEN;
  const match = /^signatures\/([0-9a-f-]{36})-([0-9a-f-]{36})\.svg$/i.exec(path);
  if (!token || !match || match[1].toLowerCase() !== studentId.toLowerCase()) return;

  try {
    // Never delete a media object while any database row still references it.
    const { data: references, error: referenceError } = await supabase
      .from("signatures")
      .select("student_id")
      .eq("svg_path", path)
      .limit(1);
    if (referenceError || (references?.length ?? 0) > 0) return;

    const encodedPath = path.split("/").map(encodeURIComponent).join("/");
    const url = "https://api.github.com/repos/Abel-Ajish/class-12n-memory-photos/contents/" + encodedPath;
    const headers = {
      Authorization: "Bearer " + token,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    };
    const existing = await fetch(url, {
      method: "GET",
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (!existing.ok) return;

    const file = await existing.json() as { sha?: string };
    if (!file.sha) return;

    await fetch(url, {
      method: "DELETE",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Remove superseded class signature", sha: file.sha }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    // Cleanup is best-effort. A failed delete leaves an unreferenced private
    // object, never a publicly reachable signature.
  }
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
  if (adminError || !admin) return NextResponse.json({ error: "Unauthorised." }, { status: 403 });

  const parsed = await parseBoundedFormData(request, MAX_REQUEST_BYTES);
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.status === 413 ? "Upload request is too large." : "Invalid upload request." },
      { status: parsed.status },
    );
  }

  const file = parsed.formData.get("signature");
  const studentId = String(parsed.formData.get("studentId") ?? "");
  if (!(file instanceof File) || file.size > 250000 || file.type !== "image/svg+xml" || !studentId) {
    return NextResponse.json({ error: "Choose an SVG under 250 KB and a student." }, { status: 400 });
  }

  const { data: student, error: studentError } = await supabase
    .from("students")
    .select("id")
    .eq("id", studentId)
    .maybeSingle();
  if (studentError || !student) return NextResponse.json({ error: "Student not found." }, { status: 400 });

  let svg: string;
  try {
    svg = cleanSvg(await file.text());
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid SVG." },
      { status: 400 },
    );
  }

  const token = process.env.GITHUB_MEDIA_TOKEN;
  if (!token) return NextResponse.json({ error: "Private media storage is not configured." }, { status: 503 });

  const { data: previousSignature, error: previousSignatureError } = await supabase
    .from("signatures")
    .select("svg_path")
    .eq("student_id", studentId)
    .maybeSingle();
  if (previousSignatureError) {
    return NextResponse.json({ error: "Could not check the existing signature." }, { status: 500 });
  }

  const path = "signatures/" + studentId + "-" + randomUUID() + ".svg";
  let sha: string | undefined;

  try {
    const saved = await fetch("https://api.github.com/repos/Abel-Ajish/class-12n-memory-photos/contents/" + path, {
      method: "PUT",
      headers: {
        Authorization: "Bearer " + token,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: "Add class signature",
        content: Buffer.from(svg).toString("base64"),
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });

    if (!saved.ok) {
      return NextResponse.json({ error: "Could not save SVG to private media storage." }, { status: 502 });
    }

    const savedData = await saved.json() as { content?: { sha?: string } };
    sha = savedData.content?.sha;

    const { error: upsertError } = await supabase.from("signatures").upsert(
      { student_id: studentId, svg_path: path, published: false },
      { onConflict: "student_id" },
    );

    if (upsertError) {
      await deletePrivateFile(path, sha);
      return NextResponse.json({ error: "Database save failed; uploaded SVG was rolled back where possible." }, { status: 500 });
    }

    if (previousSignature?.svg_path && previousSignature.svg_path !== path) {
      await deleteUnreferencedPrivateFile(previousSignature.svg_path, studentId, supabase);
    }

    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    await deletePrivateFile(path, sha);
    return NextResponse.json({ error: "Signature upload failed. Please retry." }, { status: 502 });
  }
}
