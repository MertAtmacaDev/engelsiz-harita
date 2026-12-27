"use client";

import { useRef, useState, useTransition } from "react";
import { deleteAccount } from "./actions";

const buttonClass =
  "inline-flex min-h-12 w-full items-center justify-center rounded-full px-5 font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60";

export function DeleteAccount() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleDelete() {
    setFailed(false);
    startTransition(async () => {
      const { deleted } = await deleteAccount().catch(() => ({ deleted: false }));
      // A full page load, so nothing of the deleted account stays in memory
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      if (deleted) window.location.assign("/");
      else setFailed(true);
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="mt-4 inline-flex min-h-11 items-center rounded-full border border-red-300 bg-white px-5 font-semibold text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
      >
        Hesabımı sil
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="delete-title"
        aria-describedby="delete-text"
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-5 text-zinc-900 shadow-xl backdrop:bg-zinc-950/50 sm:p-6"
      >
        <h2 id="delete-title" className="text-xl font-semibold">
          Hesabınız silinsin mi?
        </h2>
        <p id="delete-text" className="mt-2 text-zinc-600">
          Adınız, e-postanız ve oturumlarınız hemen silinir. Bildirimleriniz haritada adsız olarak kalır ve onları bir
          daha buradan göremezsiniz. Bu işlem geri alınamaz.
        </p>
        {failed && (
          <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-900">
            Hesap silinemedi. Lütfen tekrar deneyin.
          </p>
        )}
        <div className="mt-5 space-y-2">
          {/* First, so the focus does not start on the destructive button */}
          <button
            type="button"
            disabled={pending}
            onClick={() => dialogRef.current?.close()}
            className={`${buttonClass} border border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-50`}
          >
            Vazgeç
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={handleDelete}
            className={`${buttonClass} bg-red-700 text-white hover:bg-red-800`}
          >
            {pending ? "Siliniyor…" : "Evet, hesabımı sil"}
          </button>
        </div>
      </dialog>
    </>
  );
}
