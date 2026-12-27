import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { listMapObstacles } from "@/lib/obstacles";
import { ObstacleList } from "./obstacle-list";

export const metadata: Metadata = {
  title: "Engel listesi · Engelsiz Harita",
  description: "Haritadaki kaldırım engelleri liste olarak, isterseniz size en yakından başlayarak.",
};

export default function ListPage() {
  return (
    <main className="flex-1 bg-zinc-50">
      <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:py-10">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">Engel listesi</h1>
        <p className="mt-1 text-zinc-600">Haritadaki engellerin aynısı, harita kullanmadan okunabilen biçimde.</p>
        <Suspense fallback={<p className="mt-6 text-zinc-600">Yükleniyor…</p>}>
          <ListContent />
        </Suspense>
      </div>
    </main>
  );
}

async function ListContent() {
  await connection();
  return <ObstacleList obstacles={await listMapObstacles()} />;
}
