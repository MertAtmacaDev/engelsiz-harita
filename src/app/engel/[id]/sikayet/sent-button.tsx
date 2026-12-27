"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { primaryActionClass } from "@/components/page-message";
import { submitComplaintSent } from "../actions";

const MESSAGES = {
  recorded: "Teşekkürler, başvurunuz kaydedildi. Engel sayfasında başvuru sayısı görünür.",
  already_recorded: "Bu engel için başvurduğunuzu zaten kaydettiniz.",
  not_on_map: "Bu engel artık haritada değil.",
  rate_limited: "Bir saatte çok fazla başvuru kaydettiniz. Lütfen biraz sonra tekrar deneyin.",
  signed_out: "Kaydetmek için giriş yapmalısınız.",
  failed: "Kaydedilemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.",
};

export function SentButton({ obstacleId, isSent }: { obstacleId: string; isSent: boolean }) {
  const router = useRouter();
  const [message, setMessage] = useState(isSent ? MESSAGES.already_recorded : "");
  const [done, setDone] = useState(isSent);
  const [pending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      const { status } = await submitComplaintSent(obstacleId).catch(() => ({ status: "failed" as const }));
      setMessage(MESSAGES[status]);
      if (status === "recorded" || status === "already_recorded") setDone(true);
      if (status === "recorded") router.refresh();
    });
  }

  return (
    <div>
      {!done && (
        <button type="button" onClick={handleClick} disabled={pending} className={primaryActionClass}>
          {pending ? "Kaydediliyor…" : "Başvurumu yaptım"}
        </button>
      )}
      <p role="status" className="mt-2 text-zinc-700">
        {message}
      </p>
    </div>
  );
}
