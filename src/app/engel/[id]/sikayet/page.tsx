import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { Suspense } from "react";
import { z } from "zod";
import { SignInButton } from "@/components/auth-buttons";
import { textLinkClass } from "@/components/legal-page";
import { secondaryActionClass } from "@/components/page-message";
import { complaintSubject, complaintText } from "@/lib/complaint";
import { formatDate } from "@/lib/format-date";
import { fillAddress } from "@/lib/geocode";
import { OBSTACLE_TYPES } from "@/lib/obstacle-types";
import { getObstacle } from "@/lib/obstacles";
import { getCurrentUser } from "@/lib/session";
import { CopyText } from "./copy-text";
import { SentButton } from "./sent-button";

export const metadata: Metadata = {
  title: "Belediyeye bildir · Engelsiz Harita",
};

const CIMER_URL = "https://www.cimer.gov.tr/";

export default function ComplaintPage({ params }: PageProps<"/engel/[id]/sikayet">) {
  return (
    <main className="flex-1 bg-zinc-50">
      <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:py-10">
        <Suspense fallback={<p className="text-zinc-600">Yükleniyor…</p>}>
          <Complaint params={params} />
        </Suspense>
      </div>
    </main>
  );
}

async function Complaint({ params }: { params: PageProps<"/engel/[id]/sikayet">["params"] }) {
  const user = await getCurrentUser();
  const id = z.uuid().safeParse((await params).id);
  const obstacle = id.success ? await getObstacle(id.data, user?.id ?? null) : null;
  if (!obstacle || (obstacle.state !== "active" && obstacle.state !== "faded")) notFound();

  // The address lookup after the report may have failed, so it is tried again for the next visit
  if (!obstacle.address) after(() => fillAddress(obstacle.id));

  const { municipality } = obstacle;
  const type = OBSTACLE_TYPES[obstacle.type];
  const text = complaintText({
    municipality: municipality.name,
    type: obstacle.type,
    typeLabel: type.label,
    address: obstacle.address ?? `${obstacle.district}, ${obstacle.province}`,
    lat: obstacle.lat,
    lng: obstacle.lng,
    reportedOn: formatDate(obstacle.createdAt),
    today: formatDate(new Date().toISOString()),
    confirmations: obstacle.confirmations,
    passability: obstacle.passability,
  });
  const mailto = `mailto:${municipality.email}?subject=${encodeURIComponent(complaintSubject(type.label))}&body=${encodeURIComponent(text)}`;
  const hasContact = Boolean(municipality.email || municipality.webFormUrl);

  return (
    <div className="space-y-4">
      <Link href={`/engel/${obstacle.id}`} className={`inline-flex min-h-11 items-center ${textLinkClass}`}>
        Engele dön
      </Link>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">Belediyeye bildir</h1>
        <p className="mt-1 text-zinc-600">
          Bu yerden sorumlu belediye: <strong className="text-zinc-900">{municipality.name}</strong> ({obstacle.province})
        </p>
      </div>

      {obstacle.type === "parked_vehicle" && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950">
          <p className="font-semibold">Araç hâlâ oradaysa önce 155&apos;i arayın</p>
          <p className="mt-1">Trafik ekibi anında müdahale edebilir. Şikâyet metni, sorun sürekli yaşanıyorsa işe yarar.</p>
          <a href="tel:155" className={`mt-3 ${secondaryActionClass}`}>
            155&apos;i ara
          </a>
        </div>
      )}

      <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-6">
        <CopyText text={text} />
      </section>

      <section
        aria-labelledby="send-title"
        className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-6"
      >
        <h2 id="send-title" className="text-lg font-semibold text-zinc-900">
          Nasıl gönderilir?
        </h2>
        <ol className="mt-2 list-decimal space-y-2 pl-5 text-zinc-700">
          <li>Metni kopyalayın ve sonuna adınızı ekleyin.</li>
          {obstacle.photoPath && (
            <li>
              Fotoğrafı indirip başvurunuza ekleyin:{" "}
              <a href={`/api/photos/${obstacle.photoPath}`} download={`engel-${obstacle.id}.webp`} className={textLinkClass}>
                fotoğrafı indir
              </a>
            </li>
          )}
          <li>
            {hasContact
              ? "Aşağıdaki kanallardan birinden belediyeye gönderin."
              : "Aşağıdaki bağlantıdan CİMER'e gönderin. CİMER başvurunuzu ilgili belediyeye iletir."}
          </li>
        </ol>
        <div className="mt-4 flex flex-wrap gap-3">
          {municipality.email && (
            <a href={mailto} className={secondaryActionClass}>
              E-posta ile aç
            </a>
          )}
          {municipality.webFormUrl && (
            <a href={municipality.webFormUrl} target="_blank" rel="noreferrer" className={secondaryActionClass}>
              Belediyenin başvuru formu
            </a>
          )}
          {!hasContact && (
            <a href={CIMER_URL} target="_blank" rel="noreferrer" className={secondaryActionClass}>
              CİMER&apos;e git (yeni sekme)
            </a>
          )}
        </div>
      </section>

      <section
        aria-labelledby="sent-title"
        className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-6"
      >
        <h2 id="sent-title" className="text-lg font-semibold text-zinc-900">
          Başvurunuzu yaptınız mı?
        </h2>
        <p className="mt-1 mb-3 text-zinc-700">
          Kaydederseniz bu engel için kaç kişinin başvurduğu görünür. Adınız gösterilmez.
        </p>
        {user ? (
          <SentButton obstacleId={obstacle.id} isSent={obstacle.complaints.isMine} />
        ) : (
          <SignInButton callbackURL={`/engel/${obstacle.id}/sikayet`} />
        )}
      </section>
    </div>
  );
}
