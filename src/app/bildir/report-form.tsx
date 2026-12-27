"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useCallback, useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { textLinkClass } from "@/components/legal-page";
import type { LngLat } from "@/db/schema/postgis";
import { getCurrentPosition } from "@/lib/geolocation";
import { MAX_NOTE_LENGTH } from "@/lib/obstacle-rules";
import { OBSTACLE_TYPE_CODES, OBSTACLE_TYPES } from "@/lib/obstacle-types";
import { PASSABILITY, PASSABILITY_CODES } from "@/lib/passability";
import { ACCEPTED_PHOTO_TYPES, PHOTO_REQUIRED, photoProblem } from "@/lib/photo-rules";
import { PRIVACY_NOTICE_PATH, PRIVACY_POLICY_PATH } from "@/lib/privacy";
import { checkReport, type CheckState, reportObstacle, type ReportState } from "./actions";
import { DuplicateDialog } from "./duplicate-dialog";

const LocationPicker = dynamic(() => import("@/components/map/location-picker"), {
  ssr: false,
  loading: () => (
    <div className="flex h-64 items-center justify-center rounded-xl bg-zinc-100 text-sm text-zinc-600 sm:h-72">
      Harita yükleniyor…
    </div>
  ),
});

type LocationStatus = "locating" | "found" | "failed" | "moved";

const LOCATION_MESSAGES: Record<LocationStatus, string> = {
  locating: "Konumunuz alınıyor…",
  found: "Konumunuz alındı. Gerekirse pini engelin tam yerine sürükleyin.",
  failed: "Konum alınamadı. Haritada engelin olduğu yere dokunun ya da pini sürükleyin.",
  moved: "Konum güncellendi.",
};

type FormState = { status: "idle" } | CheckState | ReportState;

// "new": the user already said that the obstacles nearby are different ones
type Submission = { formData: FormData; answer?: "new" };

const initialState: FormState = { status: "idle" };

const cardClass = "min-w-0 rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-5";

async function submitReport(_previous: FormState, { formData, answer }: Submission): Promise<FormState> {
  const photo = formData.get("photo");
  const problem = photo instanceof File ? photoProblem(photo) : PHOTO_REQUIRED;
  if (problem) return { status: "error", message: problem };

  // Without the catch a lost connection would replace the whole page with an error and lose the form
  try {
    if (answer !== "new") {
      const place = new FormData();
      for (const name of ["type", "lat", "lng", "privacy"]) place.set(name, formData.get(name) ?? "");
      const check = await checkReport(place);
      if (check.status !== "clear") return check;
    }
    return await reportObstacle(formData);
  } catch {
    return {
      status: "error",
      message: "Bildirim gönderilemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.",
    };
  }
}

// Next.js hides this page instead of unmounting it when the user leaves (cacheComponents).
// An unfinished report is kept, but after a finished one the next visit starts with an empty form.
export function ReportForm({ privacyAccepted }: { privacyAccepted: boolean }) {
  const [askPrivacy, setAskPrivacy] = useState(!privacyAccepted);
  const [formKey, setFormKey] = useState(0);
  const finished = useRef(false);

  useLayoutEffect(
    () => () => {
      if (!finished.current) return;
      finished.current = false;
      setFormKey((key) => key + 1);
      // A finished report means the server has saved the answer
      setAskPrivacy(false);
    },
    [],
  );

  const handleFinished = useCallback(() => {
    finished.current = true;
  }, []);

  return <ReportFormFields key={formKey} askPrivacy={askPrivacy} onFinished={handleFinished} />;
}

function ReportFormFields({ askPrivacy, onFinished }: { askPrivacy: boolean; onFinished: () => void }) {
  const router = useRouter();
  const [state, submit] = useActionState(submitReport, initialState);
  const [pending, startTransition] = useTransition();
  // The result whose duplicate dialog the user closed to go back to the form
  const [closedResult, setClosedResult] = useState<FormState | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [position, setPosition] = useState<LngLat | null>(null);
  const [recenterKey, setRecenterKey] = useState(0);
  const [locationStatus, setLocationStatus] = useState<LocationStatus>("locating");
  const errorRef = useRef<HTMLParagraphElement>(null);
  // GPS can answer many seconds later, it must not undo a position the user chose on the map
  const pinPlacedByUser = useRef(false);

  const requestPosition = useCallback(() => {
    getCurrentPosition().then(
      ({ coords }) => {
        if (pinPlacedByUser.current) return;
        setPosition({ lng: coords.longitude, lat: coords.latitude });
        setRecenterKey((key) => key + 1);
        setLocationStatus("found");
      },
      () => {
        if (!pinPlacedByUser.current) setLocationStatus("failed");
      },
    );
  }, []);

  // The location is taken automatically when the form opens
  useEffect(() => {
    requestPosition();
  }, [requestPosition]);

  function handleLocateAgain() {
    pinPlacedByUser.current = false;
    setLocationStatus("locating");
    requestPosition();
  }

  const showOnMap = useCallback(
    (id: string) => {
      onFinished();
      router.push(`/?engel=${id}`);
      router.refresh();
    },
    [router, onFinished],
  );

  useEffect(() => {
    if (state.status === "success") {
      showOnMap(state.id);
    } else if (state.status === "error") {
      errorRef.current?.focus();
    }
  }, [state, showOnMap]);

  useEffect(() => {
    return () => {
      if (photoUrl) URL.revokeObjectURL(photoUrl);
    };
  }, [photoUrl]);

  function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    const problem = file ? photoProblem(file) : null;
    // Clear the input too, so a rejected photo is never uploaded
    if (problem) event.target.value = "";
    setPhotoError(problem);
    setPhotoUrl(file && !problem ? URL.createObjectURL(file) : null);
  }

  function handleMove(next: LngLat) {
    pinPlacedByUser.current = true;
    setPosition(next);
    setLocationStatus("moved");
  }

  // Submitting manually keeps the chosen photo when the server returns an error
  // (a plain form action would reset the form)
  function send(answer?: "new") {
    if (!formRef.current) return;
    const formData = new FormData(formRef.current);
    startTransition(() => submit({ formData, answer }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    send();
  }

  return (
    <>
      <form ref={formRef} onSubmit={handleSubmit} className="space-y-4" noValidate>
        <section className={cardClass} aria-labelledby="step-photo">
          <StepHeading id="step-photo" number={1} title="Fotoğraf" />
          {/* One input for both states, so the chosen file is kept when the preview appears */}
          <label className="group relative mt-4 block cursor-pointer overflow-hidden rounded-xl has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-blue-600">
            <input
              type="file"
              name="photo"
              accept={ACCEPTED_PHOTO_TYPES.join(",")}
              required
              className="sr-only"
              onChange={handlePhotoChange}
            />
            {photoUrl ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photoUrl} alt="Seçilen fotoğrafın önizlemesi" className="max-h-80 w-full bg-zinc-100 object-cover" />
                <span className="absolute right-3 bottom-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-white/95 px-4 text-sm font-semibold text-zinc-900 shadow-md">
                  <CameraIcon className="size-4" />
                  Fotoğrafı değiştir
                </span>
              </>
            ) : (
              <span className="flex h-44 flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-zinc-300 bg-zinc-50 text-center transition-colors group-hover:border-blue-400 group-hover:bg-blue-50/50">
                <span className="flex size-12 items-center justify-center rounded-full bg-blue-600 text-white shadow-md shadow-blue-600/30">
                  <CameraIcon className="size-6" />
                </span>
                <span>
                  <span className="block font-semibold text-zinc-900">Fotoğraf çek veya seç</span>
                  <span className="block text-sm text-zinc-500">JPEG, PNG veya WebP, en fazla 8 MB</span>
                </span>
              </span>
            )}
          </label>
          {photoError && (
            <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900">
              {photoError}
            </p>
          )}
          <p className="mt-3 flex gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <span aria-hidden="true">⚠️</span>
            Fotoğrafta araç plakası ve insan yüzü görünmemesine dikkat edin.
          </p>
        </section>

        <fieldset className={cardClass}>
          <legend className="sr-only">Engel türü</legend>
          <StepHeading number={2} title="Engel türü" />
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {OBSTACLE_TYPE_CODES.map((code) => {
              const type = OBSTACLE_TYPES[code];
              return (
                <label
                  key={code}
                  className="group relative flex min-h-24 cursor-pointer flex-col items-start gap-2 rounded-xl border border-zinc-200 bg-white p-3 transition hover:border-zinc-300 has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50/60 has-[:checked]:ring-1 has-[:checked]:ring-blue-600 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-blue-600"
                >
                  <input type="radio" name="type" value={code} required className="sr-only" />
                  <span
                    aria-hidden="true"
                    className="flex size-10 items-center justify-center rounded-full text-xl"
                    style={{ backgroundColor: `${type.color}1a` }}
                  >
                    {type.icon}
                  </span>
                  <span className="text-sm leading-snug font-medium text-zinc-900">{type.label}</span>
                  {/* Checkmark, so the selection is not shown by color alone */}
                  <span
                    aria-hidden="true"
                    className="absolute top-2.5 right-2.5 hidden size-5 items-center justify-center rounded-full bg-blue-600 text-white group-has-[:checked]:flex"
                  >
                    <svg viewBox="0 0 20 20" className="size-3.5" focusable="false">
                      <path d="m5 10.5 3.2 3L15 6.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <section className={cardClass} aria-labelledby="step-location">
          <StepHeading id="step-location" number={3} title="Konum" />
          <p className="mt-2 flex items-center gap-2 text-sm text-zinc-600" aria-live="polite">
            <span
              aria-hidden="true"
              className={`size-2 shrink-0 rounded-full ${
                locationStatus === "failed"
                  ? "bg-amber-500"
                  : locationStatus === "locating"
                    ? "animate-pulse bg-zinc-400"
                    : "bg-emerald-500"
              }`}
            />
            {LOCATION_MESSAGES[locationStatus]}
          </p>
          <div className="mt-4">
            <LocationPicker position={position} recenterKey={recenterKey} onChange={handleMove} />
          </div>
          <button
            type="button"
            onClick={handleLocateAgain}
            className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full border border-zinc-300 bg-white px-4 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <svg viewBox="0 0 20 20" className="size-4" aria-hidden="true" focusable="false">
              <circle cx="10" cy="10" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
              <circle cx="10" cy="10" r="1.8" fill="currentColor" />
              <path d="M10 1.5v3M10 15.5v3M1.5 10h3M15.5 10h3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            Konumumu tekrar al
          </button>
          <input type="hidden" name="lat" value={position?.lat ?? ""} />
          <input type="hidden" name="lng" value={position?.lng ?? ""} />
        </section>

        <fieldset className={cardClass}>
          <legend className="sr-only">Tekerlekli sandalye geçebilir mi? İsteğe bağlı</legend>
          <p aria-hidden="true" className="flex items-baseline justify-between gap-2">
            <span className="text-base font-semibold text-zinc-900">Tekerlekli sandalye geçebilir mi?</span>
            <span className="shrink-0 text-sm text-zinc-500">İsteğe bağlı</span>
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {PASSABILITY_CODES.map((code) => (
              <label
                key={code}
                className="flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border border-zinc-200 bg-white px-3 py-2 transition hover:border-zinc-300 has-[:checked]:border-blue-600 has-[:checked]:bg-blue-50/60 has-[:checked]:ring-1 has-[:checked]:ring-blue-600 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-blue-600"
              >
                <input type="radio" name="passability" value={code} className="size-5 shrink-0 accent-blue-600" />
                <span>
                  <span className="block font-medium text-zinc-900">{PASSABILITY[code].label}</span>
                  <span className="block text-sm text-zinc-600">{PASSABILITY[code].description}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <section className={cardClass}>
          <label htmlFor="note" className="flex items-baseline justify-between gap-2">
            <span className="text-base font-semibold text-zinc-900">Not</span>
            <span className="text-sm text-zinc-500">İsteğe bağlı</span>
          </label>
          <textarea
            id="note"
            name="note"
            maxLength={MAX_NOTE_LENGTH}
            rows={3}
            className="mt-3 w-full resize-none rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-base placeholder:text-zinc-500 focus-visible:border-blue-600 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-blue-600/30"
            placeholder="Örn. Okul girişinin önünde, sabahları"
          />
        </section>

        {askPrivacy && <PrivacyCheckbox />}

        {state.status === "error" && (
          <p
            ref={errorRef}
            tabIndex={-1}
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-900"
          >
            {state.message}
          </p>
        )}

        {/* On phones the button stays at the bottom of the screen */}
        <div className="sticky bottom-0 -mx-4 border-t border-zinc-200 bg-white/90 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0 sm:pb-10 sm:backdrop-blur-none">
          <button
            type="submit"
            disabled={pending || state.status === "success"}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-blue-600 px-6 text-base font-semibold text-white shadow-lg shadow-blue-600/25 transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60"
          >
            {pending || state.status === "success" ? "Gönderiliyor…" : "Gönder"}
          </button>
        </div>
      </form>

      {state.status === "duplicates" && state !== closedResult && (
        <DuplicateDialog
          duplicates={state.duplicates}
          sending={pending}
          onReportNew={() => send("new")}
          onCancel={() => setClosedResult(state)}
          onAnswered={onFinished}
          onShowOnMap={showOnMap}
        />
      )}
    </>
  );
}

// Asked once, with the first report. The texts open in a new tab so the form stays as it is.
function PrivacyCheckbox() {
  return (
    <section className={cardClass}>
      <div className="flex gap-3">
        <input
          id="privacy"
          type="checkbox"
          name="privacy"
          required
          className="mt-0.5 size-6 shrink-0 accent-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        />
        <div>
          <label htmlFor="privacy" className="block min-h-11 cursor-pointer font-medium text-zinc-900">
            Aydınlatma metnini ve gizlilik politikasını okudum.
          </label>
          <p className="flex flex-wrap gap-x-5 text-sm">
            <Link href={PRIVACY_NOTICE_PATH} target="_blank" className={`inline-flex min-h-11 items-center ${textLinkClass}`}>
              Aydınlatma metni<span className="sr-only"> (yeni sekmede açılır)</span>
            </Link>
            <Link href={PRIVACY_POLICY_PATH} target="_blank" className={`inline-flex min-h-11 items-center ${textLinkClass}`}>
              Gizlilik politikası<span className="sr-only"> (yeni sekmede açılır)</span>
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}

function StepHeading({ id, number, title }: { id?: string; number: number; title: string }) {
  return (
    <h2 id={id} className="flex items-center gap-3 text-base font-semibold text-zinc-900">
      <span
        aria-hidden="true"
        className="flex size-7 items-center justify-center rounded-full bg-zinc-900 text-sm font-semibold text-white"
      >
        {number}
      </span>
      {title}
    </h2>
  );
}

function CameraIcon({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path
        d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.6l1.2-1.8A1.5 1.5 0 0 1 10.6 3.5h2.8a1.5 1.5 0 0 1 1.3.7L15.9 6h1.6A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5v-8Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12.5" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}
