import type { Metadata } from "next";
import Link from "next/link";
import { PageMessage, primaryActionClass } from "@/components/page-message";

export const metadata: Metadata = {
  title: "Sayfa bulunamadı · Engelsiz Harita",
};

export default function NotFound() {
  return (
    <PageMessage title="Sayfa bulunamadı" text="Aradığınız sayfa yok ya da kaldırılmış olabilir.">
      <Link href="/" className={primaryActionClass}>
        Haritaya dön
      </Link>
    </PageMessage>
  );
}
