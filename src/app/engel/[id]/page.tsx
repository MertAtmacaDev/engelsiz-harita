import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { SignInButton } from "@/components/auth-buttons";
import { primaryActionClass, secondaryActionClass } from "@/components/page-message";
import { PassabilityBadge } from "@/components/passability-badge";
import { StateBadge } from "@/components/state-badge";
import { formatDate } from "@/lib/format-date";
import { REMOVED_VOTES_NEEDED } from "@/lib/obstacle-rules";
import { OBSTACLE_TYPES } from "@/lib/obstacle-types";
import { getObstacle } from "@/lib/obstacles";
import { getCurrentUser } from "@/lib/session";
import { AnswerButtons } from "./answer-buttons";
import { ReportContent } from "./report-content";

export const metadata: Metadata = {
  title: "Engel ayrıntıları · Engelsiz Harita",
};

type Params = PageProps<"/engel/[id]">["params"];

export default function ObstaclePage({ params }: PageProps<"/engel/[id]">) {
  return (
    <main className="flex-1 bg-zinc-50">
      <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:py-10">
        <Suspense fallback={<p className="text-zinc-600">Yükleniyor…</p>}>
          <ObstacleDetails params={params} />
        </Suspense>
      </div>
    </main>
  );
}

async function ObstacleDetails({ params }: { params: Params }) {
  const user = await getCurrentUser();
  const id = z.uuid().safeParse((await params).id);
  const obstacle = id.success ? await getObstacle(id.data, user?.id ?? null) : null;
  if (!obstacle) notFound();

  const type = OBSTACLE_TYPES[obstacle.type];
  const isOnMap = obstacle.state === "active" || obstacle.state === "faded";

  return (
    <div className="space-y-4">
      <article className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
        {obstacle.photoPath && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/api/photos/${obstacle.photoPath}`}
            alt={`${type.label} fotoğrafı`}
            className="block max-h-96 w-full bg-zinc-100 object-cover"
          />
        )}
        <div className="space-y-3 p-4 sm:p-6">
          <div className="flex flex-wrap gap-2">
            <StateBadge state={obstacle.state} />
            {obstacle.passability && <PassabilityBadge value={obstacle.passability} />}
          </div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-zinc-900">
            <span aria-hidden="true">{type.icon}</span>
            {type.label}
          </h1>
          {obstacle.note && <p className="text-zinc-800">{obstacle.note}</p>}
          <dl className="grid gap-x-6 gap-y-2 text-zinc-700 sm:grid-cols-2">
            <Fact label="Yer">
              {obstacle.address ?? `${obstacle.district}, ${obstacle.province}`}
            </Fact>
            <Fact label="Bildirim">Bir kullanıcı tarafından, {formatDate(obstacle.createdAt)}</Fact>
            <Fact label="Hâlâ orada diyenler">{obstacle.confirmations} kişi</Fact>
            <Fact label="Kaldırıldı diyenler">
              {obstacle.removedVotes} / {REMOVED_VOTES_NEEDED} kişi
            </Fact>
            <Fact label="Belediyeye başvuranlar">
              {obstacle.complaints.firstAt
                ? `${obstacle.complaints.total} kişi, ilk başvuru ${formatDate(obstacle.complaints.firstAt)}`
                : "Henüz yok"}
            </Fact>
          </dl>
          <div className="flex flex-wrap gap-3 pt-2">
            {isOnMap && (
              <Link href={`/?engel=${obstacle.id}`} className={secondaryActionClass}>
                Haritada göster
              </Link>
            )}
            {isOnMap && (
              <Link href={`/engel/${obstacle.id}/sikayet`} className={primaryActionClass}>
                Belediyeye bildir
              </Link>
            )}
          </div>
        </div>
      </article>

      {isOnMap && (
        <section
          aria-labelledby="answer-title"
          className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-6"
        >
          <h2 id="answer-title" className="mb-3 text-lg font-semibold text-zinc-900">
            Engel hâlâ orada mı?
          </h2>
          {user ? (
            <AnswerButtons obstacleId={obstacle.id} isOwn={obstacle.isOwn} />
          ) : (
            <>
              <p className="mb-3 text-zinc-600">Yanıt vermek için giriş yapın.</p>
              <SignInButton callbackURL={`/engel/${obstacle.id}`} />
            </>
          )}
        </section>
      )}

      {user && <ReportContent obstacleId={obstacle.id} />}
    </div>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-zinc-500">{label}</dt>
      <dd className="text-zinc-900">{children}</dd>
    </div>
  );
}
