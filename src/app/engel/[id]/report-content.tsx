"use client";

import { useState, useTransition } from "react";
import { REPORT_REASON_CODES, REPORT_REASONS } from "@/lib/report-reasons";
import { submitContentReport } from "./actions";

const MESSAGES = {
  reported: "Teşekkürler, bildiriminiz alındı.",
  already_reported: "Bu engeli daha önce bildirmişsiniz.",
  not_found: "Bu engel artık görünmüyor.",
  signed_out: "Bildirmek için giriş yapmalısınız.",
  failed: "Gönderilemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.",
};

export function ReportContent({ obstacleId }: { obstacleId: string }) {
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const reason = new FormData(event.currentTarget).get("reason");
    if (typeof reason !== "string") {
      setMessage("Bir neden seçin.");
      return;
    }
    startTransition(async () => {
      const { status } = await submitContentReport(obstacleId, reason).catch(() => ({ status: "failed" as const }));
      setMessage(MESSAGES[status]);
    });
  }

  return (
    <details className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
      <summary className="flex min-h-12 cursor-pointer items-center rounded-2xl px-4 font-medium text-zinc-700 focus-visible:outline-2 focus-visible:outline-blue-600">
        Uygunsuz içerik bildir
      </summary>
      <form onSubmit={handleSubmit} className="px-4 pb-4">
        <fieldset>
          <legend className="text-sm text-zinc-600">Bu bildirimde sorun nedir?</legend>
          {REPORT_REASON_CODES.map((code) => (
            <label key={code} className="flex min-h-11 cursor-pointer items-center gap-3">
              <input type="radio" name="reason" value={code} className="size-5 accent-blue-600" />
              {REPORT_REASONS[code]}
            </label>
          ))}
        </fieldset>
        <button
          type="submit"
          disabled={pending}
          className="mt-3 inline-flex min-h-11 items-center rounded-full border border-zinc-300 bg-white px-5 font-semibold text-zinc-900 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60"
        >
          {pending ? "Gönderiliyor…" : "Bildir"}
        </button>
        <p role="status" className="mt-2 text-zinc-700">
          {message}
        </p>
      </form>
    </details>
  );
}
