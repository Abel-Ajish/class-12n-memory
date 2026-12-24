"use client";

import { useState } from "react";

const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const MAX_THUMBNAIL_BYTES = 512 * 1024;

export default function PhotoUploader({ albums }: { albums: { id: string; title: string }[] }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");

    try {
      const form = event.currentTarget;
      const file = (form.elements.namedItem("photo") as HTMLInputElement).files?.[0];
      if (!file) throw new Error("Choose a photo first.");

      const bitmap = await createImageBitmap(file);
      let image: Blob;
      let thumbnail: Blob;
      try {
        const encode = (maxDimension: number, quality: number) =>
          new Promise<Blob>((resolve, reject) => {
            const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
            const canvas = document.createElement("canvas");
            canvas.width = Math.round(bitmap.width * scale);
            canvas.height = Math.round(bitmap.height * scale);
            const context = canvas.getContext("2d");
            if (!context) return reject(new Error("Image processing failed."));
            context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
            canvas.toBlob(
              (blob) => blob ? resolve(blob) : reject(new Error("WebP conversion failed.")),
              "image/webp",
              quality,
            );
          });

        [image, thumbnail] = await Promise.all([
          encode(1600, 0.82),
          encode(480, 0.68),
        ]);
      } finally {
        bitmap.close();
      }

      if (image.size > MAX_IMAGE_BYTES) {
        throw new Error("The compressed photo is over 3 MB. Try a smaller original image.");
      }
      if (thumbnail.size > MAX_THUMBNAIL_BYTES) {
        throw new Error("The compressed thumbnail is over 512 KB. Try a smaller original image.");
      }

      const data = new FormData(form);
      data.delete("photo");
      data.append("image", image, "photo.webp");
      data.append("thumbnail", thumbnail, "thumbnail.webp");

      const response = await fetch("/api/admin/media", {
        method: "POST",
        body: data,
        credentials: "same-origin",
        cache: "no-store",
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Upload failed.");

      setMessage("Photo saved as a draft. Publish it after checking consent and the caption.");
      form.reset();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="admin-form" onSubmit={submit}>
      <label>
        Photo title
        <input name="title" maxLength={120} placeholder="Optional caption" />
      </label>
      <label>
        Album
        <select name="albumId">
          <option value="">No album</option>
          {albums.map((album) => <option key={album.id} value={album.id}>{album.title}</option>)}
        </select>
      </label>
      <label>
        Photo file
        <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required />
      </label>
      <button disabled={busy}>
        {busy ? "Optimising and uploading…" : "Upload photo as draft"}
      </button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
