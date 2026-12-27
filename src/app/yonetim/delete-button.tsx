"use client";

export function DeleteButton({ className }: { className: string }) {
  return (
    <button
      type="submit"
      name="action"
      value="delete"
      className={className}
      onClick={(event) => {
        if (!window.confirm("Engel ve fotoğrafı kalıcı olarak silinsin mi? Bu işlem geri alınamaz.")) event.preventDefault();
      }}
    >
      Sil
    </button>
  );
}
