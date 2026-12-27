import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { z } from "zod";
import { textLinkClass } from "@/components/legal-page";
import { DistrictTable, StatisticsSummary, TypeTable } from "@/components/statistics-tables";
import { formatDate } from "@/lib/format-date";
import { MONTH_PATTERN, monthLabel, monthOf, monthRange } from "@/lib/months";
import type { ObstacleState } from "@/lib/obstacle-rules";
import { OBSTACLE_TYPES } from "@/lib/obstacle-types";
import { getStatistics, listReportedProvinces, listReportRows } from "@/lib/statistics";
import { PrintButton } from "./print-button";

export const metadata: Metadata = {
  title: "Aylık rapor · Engelsiz Harita",
};

const STATE_LABELS: Record<ObstacleState, string> = {
  active: "Yerinde",
  faded: "Doğrulama bekliyor",
  expired: "Süresi doldu",
  resolved: "Kaldırıldı",
  hidden: "Gizli",
};

export default function MonthlyReportPage({ searchParams }: PageProps<"/istatistik/rapor">) {
  return (
    <main className="flex-1 bg-zinc-50 print:bg-white">
      <div className="mx-auto w-full max-w-3xl px-4 py-8 print:max-w-none print:p-0">
        <Suspense fallback={<p className="text-zinc-600">Rapor hazırlanıyor…</p>}>
          <MonthlyReport searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function MonthlyReport({ searchParams }: { searchParams: PageProps<"/istatistik/rapor">["searchParams"] }) {
  await connection();
  const query = await searchParams;
  const today = new Date();
  const month = z.string().regex(MONTH_PATTERN).catch(monthOf(today)).parse(query.ay);
  const province = (await listReportedProvinces()).find((name) => name === query.il);
  const filter = { ...monthRange(month), province };
  const [statistics, rows] = await Promise.all([getStatistics(filter), listReportRows(filter)]);

  return (
    <article className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/istatistik" className={`inline-flex min-h-11 items-center ${textLinkClass}`}>
          İstatistiğe dön
        </Link>
        <PrintButton />
      </div>

      <header>
        <p className="text-sm font-medium text-zinc-600">Engelsiz Harita</p>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
          Kaldırım engelleri raporu, {monthLabel(month)}
        </h1>
        <p className="mt-1 text-zinc-600">
          Bölge: {province ?? "Tüm Türkiye"} · Hazırlanma tarihi: {formatDate(today.toISOString())}
        </p>
      </header>

      <StatisticsSummary statistics={statistics} />
      {statistics.total === 0 ? (
        <p className="text-zinc-700">Bu ay bildirilen engel yok.</p>
      ) : (
        <div className="space-y-8 overflow-x-auto rounded-2xl border border-zinc-200 bg-white p-4 sm:p-6 print:overflow-visible print:border-0 print:p-0">
          <TypeTable rows={statistics.byType} />
          <DistrictTable rows={statistics.byDistrict} />
          <table className="w-full border-collapse text-sm text-zinc-800">
            <caption className="pb-2 text-left text-lg font-semibold text-zinc-900">Bildirilen engeller</caption>
            <thead className="text-zinc-600">
              <tr>
                {["Tarih", "Engel", "Yer", "Durum"].map((title) => (
                  <th key={title} scope="col" className="border-b border-zinc-200 px-2 py-2 text-left">{title}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="break-inside-avoid">
                  <td className="border-b border-zinc-200 px-2 py-2 whitespace-nowrap">{formatDate(row.createdAt)}</td>
                  <td className="border-b border-zinc-200 px-2 py-2">{OBSTACLE_TYPES[row.type].label}</td>
                  <td className="border-b border-zinc-200 px-2 py-2">{row.place}</td>
                  <td className="border-b border-zinc-200 px-2 py-2">{STATE_LABELS[row.state]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-sm text-zinc-600">
        Sayılar seçilen ayda bildirilen engelleri kapsar, durumları raporun hazırlandığı güne göredir. İlçe sınırları ve
        harita © OpenStreetMap katkıcıları.
      </p>
    </article>
  );
}
