import { OBSTACLE_TYPES } from "@/lib/obstacle-types";
import type { Statistics } from "@/lib/statistics";

const cellClass = "border-b border-zinc-200 px-3 py-2.5 text-left";
const numberClass = "border-b border-zinc-200 px-3 py-2.5 text-right tabular-nums";

export function StatisticsSummary({ statistics }: { statistics: Statistics }) {
  const facts = [
    { label: "Bildirilen engel", value: statistics.total },
    { label: "Hâlâ orada yanıtı", value: statistics.confirmations },
    { label: "Belediyeye başvurulan engel", value: statistics.complained },
    { label: "Kaldırılan engel", value: statistics.resolved },
  ];
  return (
    <div>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4 print:grid-cols-4">
        {facts.map(({ label, value }) => (
          <div
            key={label}
            className="flex flex-col-reverse justify-end rounded-2xl border border-zinc-200 bg-white p-3 sm:p-4"
          >
            <dt className="text-sm text-zinc-600">{label}</dt>
            <dd className="text-2xl font-semibold tabular-nums text-zinc-900 sm:text-3xl">{value}</dd>
          </div>
        ))}
      </dl>
      {statistics.complained > 0 && (
        <p className="mt-3 text-zinc-700">
          Başvuru yapılan {statistics.complained} engelden {statistics.resolvedAfterComplaint} tanesi başvurudan sonra
          kaldırıldı.
        </p>
      )}
    </div>
  );
}

export function TypeTable({ rows }: { rows: Statistics["byType"] }) {
  const largest = Math.max(1, ...rows.map((row) => row.total));
  return (
    <table className="w-full border-collapse text-zinc-800">
      <caption className="pb-2 text-left text-lg font-semibold text-zinc-900">Türe göre</caption>
      <thead className="text-sm text-zinc-600">
        <tr>
          <th scope="col" className={cellClass}>Engel türü</th>
          <th scope="col" className={numberClass}>Bildirilen</th>
          <th scope="col" className={numberClass}>Kaldırılan</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const type = OBSTACLE_TYPES[row.type];
          return (
            <tr key={row.type}>
              <th scope="row" className={`${cellClass} font-normal`}>
                <span aria-hidden="true">{type.icon}</span> {type.label}
                {/* The bar repeats the number next to it */}
                <span aria-hidden="true" className="mt-1.5 block h-1.5 rounded-full bg-zinc-100">
                  <span className="block h-full rounded-full bg-blue-600" style={{ width: `${(row.total / largest) * 100}%` }} />
                </span>
              </th>
              <td className={numberClass}>{row.total}</td>
              <td className={numberClass}>{row.resolved}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function DistrictTable({ rows }: { rows: Statistics["byDistrict"] }) {
  return (
    <table className="w-full border-collapse text-zinc-800">
      <caption className="pb-2 text-left text-lg font-semibold text-zinc-900">İlçeye göre</caption>
      <thead className="text-sm text-zinc-600">
        <tr>
          <th scope="col" className={cellClass}>İl</th>
          <th scope="col" className={cellClass}>İlçe</th>
          <th scope="col" className={numberClass}>Bildirilen</th>
          <th scope="col" className={numberClass}>Başvurulan</th>
          <th scope="col" className={numberClass}>Kaldırılan</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={`${row.province}/${row.district}`}>
            <td className={cellClass}>{row.province}</td>
            <th scope="row" className={`${cellClass} font-normal`}>{row.district}</th>
            <td className={numberClass}>{row.total}</td>
            <td className={numberClass}>{row.complained}</td>
            <td className={numberClass}>{row.resolved}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
