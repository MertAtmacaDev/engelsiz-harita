import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatDate } from "@/lib/format-date";
import { listModerationItems, type ModerationItem } from "@/lib/moderation";
import { OBSTACLE_TYPES } from "@/lib/obstacle-types";
import { REPORT_REASONS } from "@/lib/report-reasons";
import { getCurrentUser } from "@/lib/session";
import { moderate } from "./actions";
import { DeleteButton } from "./delete-button";

export const metadata: Metadata = {
  title: "Yönetim · Engelsiz Harita",
  robots: { index: false },
};

const buttonClass =
  "inline-flex min-h-11 items-center rounded-full border px-5 font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";
const neutralClass = `${buttonClass} border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-50`;

export default function AdminPage() {
  return (
    <main className="flex-1 bg-zinc-50">
      <div className="mx-auto w-full max-w-3xl px-4 py-8">
        <Suspense fallback={<p className="text-zinc-600">Yükleniyor…</p>}>
          <ModerationList />
        </Suspense>
      </div>
    </main>
  );
}

async function ModerationList() {
  const user = await getCurrentUser();
  if (user?.role !== "admin") notFound();

  const items = await listModerationItems();
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">İncelenecek engeller</h1>
      <p className="mt-1 text-zinc-600">
        Uygunsuz içerik bildirimi alan ya da gizlenmiş engeller. Geri açılan engelin eski bildirimleri silinir.
      </p>
      {items.length === 0 && <p className="mt-6 text-zinc-700">İncelenecek engel yok.</p>}
      <ul className="mt-6 space-y-4">
        {items.map((item) => (
          <ModerationCard key={item.id} item={item} />
        ))}
      </ul>
    </>
  );
}

function ModerationCard({ item }: { item: ModerationItem }) {
  const label = OBSTACLE_TYPES[item.type].label;
  return (
    <li className="flex flex-col gap-4 rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm sm:flex-row">
      {item.photoPath && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/api/photos/${item.photoPath}`}
          alt={`${label} fotoğrafı`}
          className="h-40 w-full shrink-0 rounded-xl bg-zinc-100 object-cover sm:size-40"
        />
      )}
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-zinc-900">
          {label}{" "}
          <span className={`ml-1 text-sm font-medium ${item.isHidden ? "text-red-700" : "text-emerald-700"}`}>
            {item.isHidden ? "Gizli" : "Görünüyor"}
          </span>
        </p>
        {item.note && <p className="text-zinc-800">{item.note}</p>}
        <p className="text-sm text-zinc-600">
          {item.district}, {item.province} · {formatDate(item.createdAt)}
        </p>
        <p className="mt-2 text-sm font-medium text-zinc-900">{item.reasons.length} bildirim</p>
        <ul className="list-disc pl-5 text-sm text-zinc-700">
          {item.reasons.map((reason, index) => (
            <li key={index}>{REPORT_REASONS[reason]}</li>
          ))}
        </ul>
        <form action={moderate} className="mt-3 flex flex-wrap gap-2">
          <input type="hidden" name="id" value={item.id} />
          {(item.isHidden || item.reasons.length > 0) && (
            <button type="submit" name="action" value="restore" className={neutralClass}>
              {item.isHidden ? "Geri aç" : "Sorun yok"}
            </button>
          )}
          {!item.isHidden && (
            <button type="submit" name="action" value="hide" className={neutralClass}>
              Gizle
            </button>
          )}
          <DeleteButton className={`${buttonClass} border-red-300 bg-white text-red-700 hover:bg-red-50`} />
        </form>
      </div>
    </li>
  );
}
