import "server-only";

type BoundedFormResult =
  | { ok: true; formData: FormData }
  | { ok: false; status: 400 | 413 };

export async function parseBoundedFormData(
  request: Request,
  maxBytes: number,
): Promise<BoundedFormResult> {
  const contentLength = request.headers.get("content-length");
  if (contentLength !== null) {
    if (!/^\d+$/.test(contentLength)) return { ok: false, status: 400 };
    if (Number(contentLength) > maxBytes) return { ok: false, status: 413 };
  }

  const reader = request.body?.getReader();
  if (!reader) return { ok: false, status: 400 };

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return { ok: false, status: 413 };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, status: 400 };
  } finally {
    reader.releaseLock();
  }

  try {
    const headers = new Headers(request.headers);
    headers.delete("content-length");
    const buffered = new Request(request.url, {
      method: request.method,
      headers,
      body: Buffer.concat(chunks.map((chunk) => Buffer.from(chunk))),
    });
    return { ok: true, formData: await buffered.formData() };
  } catch {
    return { ok: false, status: 400 };
  }
}
