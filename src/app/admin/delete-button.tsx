"use client";

import type { FormEvent } from "react";

export default function DeleteButton({
  action,
  id,
  label = "Delete",
  confirmation,
}: {
  action: (formData: FormData) => void | Promise<void>;
  id: string;
  label?: string;
  confirmation: string;
}) {
  function confirmDelete(event: FormEvent<HTMLFormElement>) {
    if (!window.confirm(confirmation)) event.preventDefault();
  }

  return (
    <form action={action} onSubmit={confirmDelete}>
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="quiet-button delete-button">
        {label}
      </button>
    </form>
  );
}
