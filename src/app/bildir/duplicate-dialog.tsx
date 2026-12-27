"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { PassabilityBadge } from "@/components/passability-badge";
import { formatDate } from "@/lib/format-date";
import { OBSTACLE_TYPES } from "@/lib/obstacle-types";
import type { DuplicateObstacle } from "@/lib/obstacles";
import { type ConfirmState, submitAnswer } from "./actions";

const buttonClass =
  "inline-flex min-h-12 w-full items-center justify-center rounded-full px-5 text-base font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60";
const primaryClass = `${buttonClass} bg-blue-600 text-white hover:bg-blue-700`;
const secondaryClass = `${buttonClass} border border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-50`;

const ERRORS: Partial<Record<ConfirmState["status"], string>> = {
  not_on_map: "Bu engel artık haritada değil. Hâlâ oradaysa yeni engel olarak bildirebilirsiniz.",
  rate_limited: "Bir saatte çok fazla doğrulama yaptınız. Lütfen biraz sonra tekrar deneyin.",
  signed_out: "Oturumunuz kapanmış. Lütfen yeniden giriş yapın.",
};
const CONNECTION_ERROR = "Doğrulama gönderilemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.";

type Props = {
  duplicates: DuplicateObstacle[];
  // The new report is being sent
  sending: boolean;
  onReportNew: () => void;
  onCancel: () => void;
  // An answer was saved, the form is no longer needed
  onAnswered: () => void;
  onShowOnMap: (id: string) => void;
};

export function DuplicateDialog({ duplicates, sending, onReportNew, onCancel, onAnswered, onShowOnMap }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);
  const [confirming, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [answered, setAnswered] = useState<{ obstacle: DuplicateObstacle; isNewAnswer: boolean } | null>(null);
  const busy = sending || confirming;

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  // The pressed button is gone, so the focus moves to the result
  useEffect(() => {
    if (answered) resultRef.current?.focus();
  }, [answered]);

  function handleConfirm(obstacle: DuplicateObstacle) {
    setError(null);
    startTransition(async () => {
      const { status } = await submitAnswer(obstacle.id, true).catch(() => ({ status: "failed" as const }));
      if (status === "confirmed" || status === "already_answered") {
        onAnswered();
        setAnswered({ obstacle, isNewAnswer: status === "confirmed" });
      } else if (status === "own_obstacle") {
        onShowOnMap(obstacle.id);
      } else {
        setError(status === "failed" ? CONNECTION_ERROR : (ERRORS[status] ?? CONNECTION_ERROR));
      }
    });
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="duplicate-title"
      // Escape. While something is being sent the dialog stays open.
      onCancel={(event) => {
        event.preventDefault();
        if (busy) return;
        if (answered) onShowOnMap(answered.obstacle.id);
        else onCancel();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl bg-white p-5 text-zinc-900 shadow-xl backdrop:bg-zinc-950/50 sm:p-6"
    >
      {answered ? (
        <>
          <h2 ref={resultRef} id="duplicate-title" tabIndex={-1} className="text-xl font-semibold outline-none">
            {answered.isNewAnswer ? "Teşekkürler, doğrulamanız eklendi" : "Bu engeli zaten yanıtladınız"}
          </h2>
          <p className="mt-2 text-zinc-600">{answeredText(answered.obstacle, answered.isNewAnswer)}</p>
          <button type="button" onClick={() => onShowOnMap(answered.obstacle.id)} className={`mt-5 ${primaryClass}`}>
            Haritada göster
          </button>
        </>
      ) : (
        <>
          <h2 id="duplicate-title" className="text-xl font-semibold">
            Bu engel zaten bildirilmiş olabilir
          </h2>
          <p className="mt-1 text-zinc-600">
            {duplicates.length === 1
              ? "Yakında aynı türde bir engel var. Gördüğünüz engel bu mu?"
              : `Yakında aynı türde ${duplicates.length} engel var. Gördüğünüz engel bunlardan biri mi?`}
          </p>

          <ul className="mt-4 space-y-4">
            {duplicates.map((obstacle) => (
              <li key={obstacle.id} className="overflow-hidden rounded-xl border border-zinc-200">
                <DuplicateDetails obstacle={obstacle} />
                <div className="px-4 pb-4">
                  {obstacle.isOwn ? (
                    <button type="button" disabled={busy} onClick={() => onShowOnMap(obstacle.id)} className={primaryClass}>
                      Evet, bu. Haritada göster
                    </button>
                  ) : (
                    <button type="button" disabled={busy} onClick={() => handleConfirm(obstacle)} className={primaryClass}>
                      Evet, bu. Hâlâ orada
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>

          {error && (
            <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-900">
              {error}
            </p>
          )}

          <div className="mt-4 space-y-2">
            <button type="button" disabled={busy} onClick={onReportNew} className={secondaryClass}>
              {sending ? "Gönderiliyor…" : "Hayır, yeni engel"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onCancel}
              className={`${buttonClass} text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900`}
            >
              Forma dön
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}

function DuplicateDetails({ obstacle }: { obstacle: DuplicateObstacle }) {
  const type = OBSTACLE_TYPES[obstacle.type];
  return (
    <>
      {obstacle.photoPath && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/api/photos/${obstacle.photoPath}`}
          alt={`${type.label} fotoğrafı`}
          className="block h-40 w-full bg-zinc-100 object-cover"
        />
      )}
      <div className="space-y-1 p-4">
        <p className="flex items-center gap-2 font-semibold">
          <span aria-hidden="true">{type.icon}</span>
          {type.label}
        </p>
        {obstacle.note && <p className="text-zinc-800">{obstacle.note}</p>}
        {obstacle.passability && <PassabilityBadge value={obstacle.passability} />}
        <p className="text-sm text-zinc-600">
          {distanceText(obstacle.distanceMeters)}, {formatDate(obstacle.createdAt)} tarihinde{" "}
          {obstacle.isOwn ? "siz bildirdiniz. Kendi bildiriminizi doğrulayamazsınız." : "bildirildi."}
        </p>
      </div>
    </>
  );
}

// GPS is not exact, so a very small distance is not shown as a number
function distanceText(meters: number): string {
  return meters < 5 ? "Hemen burada" : `Yaklaşık ${meters} m uzakta`;
}

function answeredText({ type }: DuplicateObstacle, isNewAnswer: boolean): string {
  if (!isNewAnswer) return "Aynı engel için 24 saatte bir kez yanıt verebilirsiniz. Önceki yanıtınız geçerli.";
  return OBSTACLE_TYPES[type].isTemporary
    ? "Engelin hâlâ orada olduğu kaydedildi. 24 saat daha haritada kalacak."
    : "Engelin hâlâ orada olduğu kaydedildi. Doğrulamalar belediyeye yapılacak şikâyeti güçlendirir.";
}
