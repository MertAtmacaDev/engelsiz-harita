import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { DistrictTable, StatisticsSummary, TypeTable } from "@/components/statistics-tables";
import { monthLabel, monthOf, recentMonths } from "@/lib/months";
import { getStatistics, listReportedProvinces } from "@/lib/statistics";

export const metadata: Metadata = {
  title: "İstatistik · Engelsiz Harita",
  description: "Kaldırım engellerinin il, ilçe ve türe göre sayıları ve aylık rapor.",
};

const MONTHS_IN_LIST = 12;
const selectClass =
  "mt-1 min-h-11 w-full rounded-xl border border-zinc-300 bg-white px-3 text-zinc-900 focus-visible:outline-2 focus-visible:outline-blue-600";
const buttonClass =
  "inline-flex min-h-11 items-center justify-center rounded-full px-5 font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

export default function StatisticsPage({ searchParams }: PageProps<"/istatistik">) {
  return (
    <main className="flex-1 bg-zinc-50">
      <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:py-10">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">İstatistik</h1>
        <p className="mt-1 text-zinc-600">Bugüne kadar bildirilen kaldırım engelleri.</p>
        <Suspense fallback={<p className="mt-6 text-zinc-600">Yükleniyor…</p>}>
          <StatisticsContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function StatisticsContent({ searchParams }: { searchParams: PageProps<"/istatistik">["searchParams"] }) {
  await connection();
  const provinces = await listReportedProvinces();
  const requested = (await searchParams).il;
  // Only a province from the list is accepted
  const province = provinces.find((name) => name === requested);
  const statistics = await getStatistics({ province });
  const months = recentMonths(monthOf(new Date()), MONTHS_IN_LIST);

  return (
    <div className="mt-6 space-y-8">
      <form action="/istatistik" className="flex flex-wrap items-end gap-3">
        <div className="min-w-48 flex-1">
          <label htmlFor="il" className="text-sm font-medium text-zinc-800">İl</label>
          <select id="il" name="il" defaultValue={province ?? ""} key={province ?? ""} className={selectClass}>
            <option value="">Tüm Türkiye</option>
            {provinces.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </div>
        <button type="submit" className={`${buttonClass} border border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-50`}>
          Göster
        </button>
      </form>

      <StatisticsSummary statistics={statistics} />

      {statistics.total === 0 ? (
        <p className="text-zinc-700">Henüz bildirilmiş engel yok.</p>
      ) : (
        <div className="space-y-8 overflow-x-auto rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-6">
          <TypeTable rows={statistics.byType} />
          <DistrictTable rows={statistics.byDistrict} />
        </div>
      )}

      <section aria-labelledby="report-title" className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 id="report-title" className="text-lg font-semibold text-zinc-900">Aylık rapor</h2>
        <p className="mt-1 text-zinc-600">Seçtiğiniz ayın raporunu açın, yazdırın ya da PDF olarak kaydedin.</p>
        <form action="/istatistik/rapor" className="mt-3 flex flex-wrap items-end gap-3">
          <div className="min-w-40 flex-1">
            <label htmlFor="ay" className="text-sm font-medium text-zinc-800">Ay</label>
            <select id="ay" name="ay" className={selectClass}>
              {months.map((month) => (
                <option key={month} value={month}>{monthLabel(month)}</option>
              ))}
            </select>
          </div>
          <div className="min-w-40 flex-1">
            <label htmlFor="rapor-il" className="text-sm font-medium text-zinc-800">İl</label>
            <select id="rapor-il" name="il" className={selectClass}>
              <option value="">Tüm Türkiye</option>
              {provinces.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </div>
          <button type="submit" className={`${buttonClass} bg-blue-600 text-white hover:bg-blue-700`}>
            Raporu aç
          </button>
        </form>
      </section>
    </div>
  );
}
