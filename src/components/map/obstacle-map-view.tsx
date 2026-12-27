"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import type { MapObstacle } from "@/lib/obstacles";
import { PRIVACY_POLICY_PATH } from "@/lib/privacy";
import { OBSTACLE_TYPE_CODES, OBSTACLE_TYPES, type ObstacleType } from "@/lib/obstacle-types";

// Leaflet needs the browser, so the map is never rendered on the server
const ObstacleMap = dynamic(() => import("./obstacle-map"), {
  ssr: false,
  loading: () => <MapLoading />,
});

const cornerLinkClass =
  "inline-flex min-h-11 items-center rounded-full bg-white/90 px-3 text-sm font-medium text-zinc-700 underline underline-offset-2 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-blue-600";

export function MapLoading() {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-zinc-100 text-sm text-zinc-600">
      Harita yükleniyor…
    </div>
  );
}

function subscribeToNothing() {
  return () => {};
}

function readFocusId() {
  return new URLSearchParams(window.location.search).get("engel");
}

export function ObstacleMapView({ obstacles }: { obstacles: MapObstacle[] }) {
  const [hidden, setHidden] = useState<Set<ObstacleType>>(new Set());
  const [onlyBlocked, setOnlyBlocked] = useState(false);
  const focusId = useSyncExternalStore(subscribeToNothing, readFocusId, () => null);

  const counts = useMemo(() => {
    const result = new Map<ObstacleType, number>();
    for (const obstacle of obstacles) {
      result.set(obstacle.type, (result.get(obstacle.type) ?? 0) + 1);
    }
    return result;
  }, [obstacles]);

  // The obstacle the user just reported is always shown, even when its type is filtered out
  const visible = useMemo(
    () =>
      obstacles.filter(
        (obstacle) =>
          obstacle.id === focusId ||
          (!hidden.has(obstacle.type) && (!onlyBlocked || obstacle.passability === "blocked")),
      ),
    [obstacles, hidden, onlyBlocked, focusId],
  );

  function toggle(type: ObstacleType) {
    setHidden((current) => {
      const next = new Set(current);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  }

  return (
    <div className="absolute inset-0">
      <ObstacleMap obstacles={visible} focusId={focusId} />

      {/* Filters float over the map. min-w-0: a fieldset is never narrower than its content by default. */}
      <fieldset className="pointer-events-none absolute inset-x-0 top-0 z-[1000] min-w-0">
        <legend className="sr-only">Engel türüne göre filtrele</legend>
        <div className="no-scrollbar pointer-events-auto flex gap-2 overflow-x-auto px-3 pt-3 pb-2 sm:px-4">
          <label
            className={`relative inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full border py-1 pr-3.5 pl-3 text-sm font-medium shadow-sm transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-blue-600 ${
              onlyBlocked ? "border-red-700 bg-red-700 text-white" : "border-zinc-200 bg-white text-zinc-900"
            }`}
          >
            <input
              type="checkbox"
              className="sr-only"
              checked={onlyBlocked}
              onChange={(event) => setOnlyBlocked(event.target.checked)}
            />
            <span aria-hidden="true">{onlyBlocked ? "✓" : "⛔"}</span>
            Yalnızca geçilemeyen
          </label>
          {OBSTACLE_TYPE_CODES.map((code) => {
            const type = OBSTACLE_TYPES[code];
            const checked = !hidden.has(code);
            return (
              <label
                key={code}
                className={`relative inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full border py-1 pr-3.5 pl-1.5 text-sm font-medium shadow-sm transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-blue-600 ${
                  checked
                    ? "border-zinc-200 bg-white text-zinc-900"
                    : "border-zinc-200/70 bg-white/70 text-zinc-500 line-through backdrop-blur"
                }`}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={checked}
                  onChange={() => toggle(code)}
                />
                <span
                  aria-hidden="true"
                  className={`flex size-8 items-center justify-center rounded-full text-base ${checked ? "" : "grayscale"}`}
                  style={{ backgroundColor: `${type.color}1a` }}
                >
                  {type.icon}
                </span>
                {type.shortLabel}
                <span className="rounded-full bg-zinc-100 px-1.5 text-xs tabular-nums text-zinc-600 no-underline">
                  {counts.get(code) ?? 0}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <p className="sr-only" aria-live="polite">
        Haritada {visible.length} engel gösteriliyor.
      </p>

      <nav aria-label="Diğer sayfalar" className="absolute bottom-2 left-2 z-[1000] flex flex-col items-start gap-1">
        {/* The header has these two links on wider screens */}
        <Link href="/liste" className={`${cornerLinkClass} sm:hidden`}>
          Liste
        </Link>
        <Link href="/istatistik" className={`${cornerLinkClass} sm:hidden`}>
          İstatistik
        </Link>
        <Link href={PRIVACY_POLICY_PATH} className={cornerLinkClass}>
          Gizlilik
        </Link>
      </nav>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[1000] flex flex-col items-center gap-3 px-4 pb-8">
        {obstacles.length === 0 && (
          // On phones the card is as wide as the screen, the margin keeps it above the buttons in the corners
          <div className="pointer-events-auto w-full max-w-sm rounded-2xl max-sm:mb-28 border border-zinc-200 bg-white/95 p-4 text-center shadow-lg backdrop-blur">
            <p className="font-semibold text-zinc-900">Henüz bildirilmiş engel yok</p>
            <p className="mt-1 text-sm text-zinc-600">
              Kaldırımda bir engel gördüğünüzde fotoğrafını çekin, ilk bildiren siz olun.
            </p>
          </div>
        )}
        <Link
          href="/bildir"
          className="pointer-events-auto inline-flex min-h-13 items-center gap-2 rounded-full bg-blue-600 px-6 text-base font-semibold text-white shadow-lg shadow-blue-600/30 transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true" focusable="false">
            <path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
          Engel bildir
        </Link>
      </div>
    </div>
  );
}
