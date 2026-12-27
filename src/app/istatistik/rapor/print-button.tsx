"use client";

import { primaryActionClass } from "@/components/page-message";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className={primaryActionClass}>
      Yazdır / PDF olarak kaydet
    </button>
  );
}
