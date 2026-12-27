import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SignInButton, SignOutButton } from "@/components/auth-buttons";
import { textLinkClass } from "@/components/legal-page";
import { primaryActionClass } from "@/components/page-message";
import { StateBadge } from "@/components/state-badge";
import { formatDate } from "@/lib/format-date";
import { OBSTACLE_TYPES } from "@/lib/obstacle-types";
import { listOwnReports, type OwnReport } from "@/lib/obstacles";
import { getCurrentUser } from "@/lib/session";
import { DeleteAccount } from "./delete-account";

export const metadata: Metadata = {
  title: "Hesabım · Engelsiz Harita",
};

export default function AccountPage() {
  return (
    <main className="flex-1 bg-zinc-50">
      <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:py-10">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">Hesabım</h1>
        <Suspense fallback={<p className="mt-6 text-zinc-600">Yükleniyor…</p>}>
          <Account />
        </Suspense>
      </div>
    </main>
  );
}

async function Account() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="mt-6 rounded-2xl border border-zinc-200 bg-white p-6 text-center shadow-sm">
        <p className="text-zinc-700">Bildirimlerinizi görmek için giriş yapın.</p>
        <div className="mt-4">
          <SignInButton callbackURL="/hesabim" />
        </div>
      </div>
    );
  }

  const reports = await listOwnReports(user.id);
  return (
    <>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 text-zinc-600">
        <p>
          {user.name}, {user.email}
        </p>
        {/* The header has this button on wider screens */}
        <span className="sm:hidden">
          <SignOutButton />
        </span>
      </div>
      {user.role === "admin" && (
        <Link href="/yonetim" className={`mt-2 inline-flex min-h-11 items-center ${textLinkClass}`}>
          İncelenecek engeller (yönetim)
        </Link>
      )}

      <section className="mt-6" aria-labelledby="reports-title">
        <h2 id="reports-title" className="text-lg font-semibold text-zinc-900">
          Bildirimlerim ({reports.length})
        </h2>
        {reports.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-zinc-200 bg-white p-6 text-center shadow-sm">
            <p className="text-zinc-700">Henüz engel bildirmediniz.</p>
            <Link href="/bildir" className={`mt-4 ${primaryActionClass}`}>
              Engel bildir
            </Link>
          </div>
        ) : (
          <ul className="mt-3 space-y-3">
            {reports.map((report) => (
              <ReportCard key={report.id} report={report} />
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10 border-t border-zinc-200 pt-6" aria-labelledby="account-delete-title">
        <h2 id="account-delete-title" className="text-lg font-semibold text-zinc-900">
          Hesabı silme
        </h2>
        <p className="mt-1 text-zinc-600">
          Kişisel bilgileriniz silinir, bildirdiğiniz engeller haritada adsız olarak kalır.{" "}
          <Link href="/gizlilik" className={textLinkClass}>
            Gizlilik politikası
          </Link>
        </p>
        <DeleteAccount />
      </section>
    </>
  );
}

function ReportCard({ report }: { report: OwnReport }) {
  const type = OBSTACLE_TYPES[report.type];
  return (
    <li className="relative flex gap-4 rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
      {report.photoPath && report.state !== "hidden" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/api/photos/${report.photoPath}`}
          alt=""
          loading="lazy"
          className="size-20 shrink-0 rounded-xl bg-zinc-100 object-cover"
        />
      )}
      <div className="min-w-0">
        <p className="font-semibold text-zinc-900">
          {report.state === "hidden" ? (
            type.label
          ) : (
            <Link
              href={`/engel/${report.id}`}
              className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-blue-600"
            >
              {type.label}
            </Link>
          )}
        </p>
        {report.note && <p className="truncate text-zinc-700">{report.note}</p>}
        <p className="text-sm text-zinc-600">
          {report.district}, {report.province} · {formatDate(report.createdAt)}
        </p>
        <p className="mt-2">
          <StateBadge state={report.state} />
        </p>
      </div>
    </li>
  );
}
