"use client";

import { useRef, useState } from "react";
import { primaryActionClass } from "@/components/page-message";

export function CopyText({ text }: { text: string }) {
  const textRef = useRef<HTMLTextAreaElement>(null);
  const [message, setMessage] = useState("");

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setMessage("Metin kopyalandı.");
    } catch {
      // The clipboard can be blocked, then the text is selected so it can be copied by hand
      textRef.current?.select();
      setMessage("Otomatik kopyalanamadı. Metin seçildi, elle kopyalayabilirsiniz.");
    }
  }

  return (
    <div>
      <label htmlFor="complaint" className="font-semibold text-zinc-900">
        Şikâyet metni
      </label>
      <textarea
        ref={textRef}
        id="complaint"
        readOnly
        value={text}
        rows={18}
        className="mt-2 w-full resize-y rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-3 text-[15px] leading-relaxed text-zinc-900 focus-visible:outline-2 focus-visible:outline-blue-600"
      />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" onClick={handleCopy} className={primaryActionClass}>
          Metni kopyala
        </button>
        <span role="status" className="text-zinc-700">
          {message}
        </span>
      </div>
    </div>
  );
}
