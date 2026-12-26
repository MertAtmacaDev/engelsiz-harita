import Link from "next/link";
import type { ReactNode } from "react";
import { formatDate } from "@/lib/format-date";
import { CONTACT_EMAIL, PRIVACY_UPDATED_AT } from "@/lib/privacy";

export const textLinkClass =
  "font-medium text-blue-700 underline underline-offset-2 hover:text-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

type LegalPageProps = {
  title: string;
  intro: string;
  other: { href: string; label: string };
  children: ReactNode;
};

export function LegalPage({ title, intro, other, children }: LegalPageProps) {
  return (
    <main className="flex-1 bg-zinc-50">
      <article className="mx-auto w-full max-w-2xl px-4 py-8 text-zinc-700 sm:py-12">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">{title}</h1>
        <p className="mt-2 text-sm text-zinc-600">Son güncelleme: {formatDate(PRIVACY_UPDATED_AT)}</p>
        <p className="mt-4">{intro}</p>
        {children}
        <nav aria-label="İlgili sayfalar" className="mt-10 flex flex-wrap gap-x-6 border-t border-zinc-200 pt-4">
          <Link href={other.href} className={`inline-flex min-h-11 items-center ${textLinkClass}`}>
            {other.label}
          </Link>
          <Link href="/" className={`inline-flex min-h-11 items-center ${textLinkClass}`}>
            Haritaya dön
          </Link>
        </nav>
      </article>
    </main>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold text-zinc-900">{title}</h2>
      <div className="mt-2 space-y-3 [&_li]:mt-1.5 [&_ul]:list-disc [&_ul]:pl-5">{children}</div>
    </section>
  );
}

export function ContactAddress() {
  if (!CONTACT_EMAIL) return <strong>(iletişim adresi yayından önce eklenecek)</strong>;
  return (
    <a href={`mailto:${CONTACT_EMAIL}`} className={textLinkClass}>
      {CONTACT_EMAIL}
    </a>
  );
}
