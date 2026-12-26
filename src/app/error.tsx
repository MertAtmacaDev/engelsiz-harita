"use client";

import { useEffect } from "react";
import { PageMessage, primaryActionClass, secondaryActionClass } from "@/components/page-message";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <PageMessage title="Bir sorun oluştu" text="Sayfa yüklenemedi. Tekrar deneyin, olmazsa biraz sonra yeniden gelin.">
      <button type="button" onClick={() => retry()} className={primaryActionClass}>
        Tekrar dene
      </button>
      {/* A full page load, so a broken page state is not carried over */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/" className={secondaryActionClass}>
        Haritaya dön
      </a>
    </PageMessage>
  );
}
