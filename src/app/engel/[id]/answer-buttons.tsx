"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { type ConfirmState, submitAnswer } from "@/app/bildir/actions";
import { REMOVED_VOTES_NEEDED } from "@/lib/obstacle-rules";

type Status = ConfirmState["status"] | "failed";

const MESSAGES: Record<Status, string> = {
  confirmed: "Teşekkürler, engelin hâlâ orada olduğu kaydedildi.",
  voted_removed: `Teşekkürler, yanıtınız kaydedildi. ${REMOVED_VOTES_NEEDED} farklı kişi "kaldırıldı" dediğinde engel haritadan kalkar.`,
  resolved: "Teşekkürler. Yeterli sayıda kişi doğruladı, engel haritadan kaldırıldı.",
  already_answered: "Bu engeli son 24 saat içinde zaten yanıtladınız.",
  own_obstacle: "Kendi bildiriminizi doğrulayamazsınız.",
  not_on_map: "Bu engel artık haritada değil.",
  rate_limited: "Bir saatte çok fazla yanıt verdiniz. Lütfen biraz sonra tekrar deneyin.",
  signed_out: "Yanıt vermek için giriş yapmalısınız.",
  failed: "Yanıt gönderilemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.",
};
const SAVED: Status[] = ["confirmed", "voted_removed", "resolved"];

const buttonClass =
  "inline-flex min-h-12 flex-1 items-center justify-center rounded-full border px-5 font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60";

export function AnswerButtons({ obstacleId, isOwn }: { obstacleId: string; isOwn: boolean }) {
  const router = useRouter();
  const [status, setStatus] = useState<Status | null>(null);
  const [pending, startTransition] = useTransition();

  function answer(stillThere: boolean) {
    setStatus(null);
    startTransition(async () => {
      const result = await submitAnswer(obstacleId, stillThere).catch(() => ({ status: "failed" as const }));
      setStatus(result.status);
      if (SAVED.includes(result.status)) router.refresh();
    });
  }

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {!isOwn && (
          <button
            type="button"
            disabled={pending}
            onClick={() => answer(true)}
            className={`${buttonClass} border-blue-600 bg-blue-600 text-white hover:bg-blue-700`}
          >
            Hâlâ orada
          </button>
        )}
        <button
          type="button"
          disabled={pending}
          onClick={() => answer(false)}
          className={`${buttonClass} border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-50`}
        >
          Kaldırıldı
        </button>
      </div>
      {isOwn && (
        <p className="mt-2 text-sm text-zinc-600">
          Bu engeli siz bildirdiniz, bu yüzden &quot;Hâlâ orada&quot; yanıtını başkaları verebilir.
        </p>
      )}
      <p
        role="status"
        className={
          status
            ? `mt-3 rounded-xl px-4 py-3 ${SAVED.includes(status) ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"}`
            : "sr-only"
        }
      >
        {status && MESSAGES[status]}
      </p>
    </div>
  );
}
