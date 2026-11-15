import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { SignInButton } from "@/components/auth-buttons";
import { BrandMark } from "@/components/brand-mark";
import { auth } from "@/lib/auth";
import { ReportForm } from "./report-form";

export const metadata: Metadata = {
  title: "Engel bildir · Engelsiz Harita",
};

export default function ReportPage() {
  return (
    <main className="flex-1 bg-zinc-50">
      <div className="mx-auto w-full max-w-xl px-4 pt-6 sm:pt-10">
        <Link
          href="/"
          className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm font-medium text-zinc-600 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <svg viewBox="0 0 20 20" className="size-4" aria-hidden="true" focusable="false">
            <path d="M12.5 4.5 7 10l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Haritaya dön
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">Engel bildir</h1>
        <p className="mt-1 text-zinc-600">Fotoğraf çekin, türü seçin, gönderin. Konumunuz otomatik alınır.</p>
        <div className="mt-6">
          <Suspense fallback={<p className="text-zinc-600">Yükleniyor…</p>}>
            <ReportGate />
          </Suspense>
        </div>
      </div>
    </main>
  );
}

async function ReportGate() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 text-center shadow-sm sm:p-8">
        <BrandMark className="mx-auto size-12" />
        <h2 className="mt-4 text-lg font-semibold text-zinc-900">Bildirim için giriş yapın</h2>
        <p className="mx-auto mt-1 max-w-sm text-zinc-600">
          Haritayı herkes görebilir. Engel bildirmek için Google hesabınızla giriş yapmanız yeterli. Adınız haritada
          görünmez.
        </p>
        <div className="mt-6">
          <SignInButton callbackURL="/bildir" />
        </div>
      </div>
    );
  }

  return <ReportForm />;
}
