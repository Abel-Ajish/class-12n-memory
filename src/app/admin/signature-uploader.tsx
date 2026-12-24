"use client";

import { useState } from "react";

export default function SignatureUploader({ students }: { students: { id: string; display_name: string }[] }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");

    try {
      const form = new FormData(event.currentTarget);
      const response = await fetch("/api/admin/signatures", {
        method: "POST",
        body: form,
        credentials: "same-origin",
        cache: "no-store",
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Upload failed.");

      setMessage("Signature saved as a draft.");
      event.currentTarget.reset();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="admin-form" onSubmit={submit}>
      <label>
        Student
        <select name="studentId" required defaultValue="">
          <option value="" disabled>Select student</option>
          {students.map((student) => (
            <option key={student.id} value={student.id}>{student.display_name}</option>
          ))}
        </select>
      </label>
      <label>
        SVG signature
        <input name="signature" type="file" accept=".svg,image/svg+xml" required />
      </label>
      <button disabled={busy || students.length === 0}>
        {busy ? "Checking and uploading…" : "Upload signature as draft"}
      </button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
