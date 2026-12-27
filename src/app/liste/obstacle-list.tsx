"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PassabilityBadge } from "@/components/passability-badge";
import { distanceMeters, formatDistance } from "@/lib/distance";
import { formatDate } from "@/lib/format-date";
import { getCurrentPosition } from "@/lib/geolocation";
import { OBSTACLE_TYPE_CODES, OBSTACLE_TYPES } from "@/lib/obstacle-types";
import type { MapObstacle } from "@/lib/obstacles";

const PAGE_SIZE = 20;
const controlClass =
  "min-h-11 rounded-full border border-zinc-300 bg-white px-4 font-medium text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

export function ObstacleList({ obstacles }: { obstacles: MapObstacle[] }) {
  const [type, setType] = useState("");
  const [onlyBlocked, setOnlyBlocked] = useState(false);
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [message, setMessage] = useState("");
  const [locating, setLocating] = useState(false);
  const [shown, setShown] = useState(PAGE_SIZE);

  const matching = useMemo(() => {
    const rows = obstacles
      .filter((o) => (type === "" || o.type === type) && (!onlyBlocked || o.passability === "blocked"))
      .map((obstacle) => ({ obstacle, distance: position ? distanceMeters(position, obstacle) : null }));
    // Without a position the newest ones come first, as they arrive from the server
    return position ? rows.sort((a, b) => a.distance! - b.distance!) : rows;
  }, [obstacles, type, onlyBlocked, position]);

  async function handleLocate() {
    setLocating(true);
    setMessage("Konumunuz alınıyor…");
    try {
      const { coords } = await getCurrentPosition();
      setPosition({ lat: coords.latitude, lng: coords.longitude });
      setShown(PAGE_SIZE);
      setMessage("Liste size en yakın engelden başlıyor. Uzaklıklar kuş uçuşudur.");
    } catch {
      setMessage("Konum alınamadı. Tarayıcıdaki konum iznini kontrol edin.");
    } finally {
      setLocating(false);
    }
  }

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleLocate}
          disabled={locating}
          className="inline-flex min-h-11 items-center rounded-full bg-blue-600 px-5 font-semibold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60"
        >
          Bana en yakınları göster
        </button>
        <label className="flex items-center gap-2">
          <span className="sr-only">Engel türü</span>
          <select
            value={type}
            onChange={(event) => {
              setType(event.target.value);
              setShown(PAGE_SIZE);
            }}
            className={controlClass}
          >
            <option value="">Bütün türler</option>
            {OBSTACLE_TYPE_CODES.map((code) => (
              <option key={code} value={code}>
                {OBSTACLE_TYPES[code].label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-zinc-900">
          <input
            type="checkbox"
            checked={onlyBlocked}
            onChange={(event) => {
              setOnlyBlocked(event.target.checked);
              setShown(PAGE_SIZE);
            }}
            className="size-5 accent-blue-600"
          />
          Yalnızca geçilemeyenler
        </label>
      </div>
      <p role="status" className="mt-3 min-h-6 text-zinc-700">
        {message}
      </p>
      <p aria-live="polite" className="text-sm text-zinc-600">
        {matching.length} engel
      </p>

      {/* list-none removes the list role in some screen readers, so it is set again */}
      <ul role="list" className="mt-2 space-y-3">
        {matching.slice(0, shown).map(({ obstacle, distance }) => {
          const { label, icon } = OBSTACLE_TYPES[obstacle.type];
          return (
            <li key={obstacle.id} className="relative rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <Link
                  href={`/engel/${obstacle.id}`}
                  className="font-semibold text-zinc-900 after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-blue-600"
                >
                  <span aria-hidden="true">{icon}</span> {label}
                </Link>
                {distance !== null && (
                  <span className="shrink-0 font-semibold tabular-nums text-blue-700">{formatDistance(distance)}</span>
                )}
              </div>
              {obstacle.note && <p className="mt-1 text-zinc-800">{obstacle.note}</p>}
              <p className="mt-1 text-sm text-zinc-600">
                {obstacle.district}, {obstacle.province} · {formatDate(obstacle.createdAt)}
                {obstacle.isFaded && " · 6 saattir doğrulanmadı"}
              </p>
              {obstacle.passability && (
                <p className="mt-2">
                  <PassabilityBadge value={obstacle.passability} />
                </p>
              )}
            </li>
          );
        })}
      </ul>
      {matching.length === 0 && <p className="mt-2 text-zinc-700">Bu seçime uyan engel yok.</p>}
      {matching.length > shown && (
        <button type="button" onClick={() => setShown((count) => count + PAGE_SIZE)} className={`mt-4 w-full ${controlClass}`}>
          Daha fazla göster
        </button>
      )}
    </div>
  );
}
