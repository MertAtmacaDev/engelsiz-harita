"use client";

import L from "leaflet";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { Marker, Popup, useMap, useMapEvents } from "react-leaflet";
import type { MapObstacle } from "@/lib/obstacles";
import { PassabilityBadge } from "@/components/passability-badge";
import { formatDate } from "@/lib/format-date";
import { OBSTACLE_TYPES, type ObstacleType } from "@/lib/obstacle-types";
import { LocateButton } from "./locate-button";
import { TURKEY_BOUNDS } from "./map-constants";
import { TurkeyMap } from "./turkey-map";

const iconCache = new Map<string, L.DivIcon>();

function obstacleIcon(type: ObstacleType, faded: boolean, blocked: boolean): L.DivIcon {
  const key = `${type}-${faded}-${blocked}`;
  let icon = iconCache.get(key);
  if (!icon) {
    const { icon: symbol, color } = OBSTACLE_TYPES[type];
    icon = L.divIcon({
      className: "",
      html: `<span class="obstacle-marker${faded ? " obstacle-marker--faded" : ""}${blocked ? " obstacle-marker--blocked" : ""}" style="--marker-color:${color}">${symbol}</span>`,
      iconSize: [44, 44],
      iconAnchor: [22, 22],
      popupAnchor: [0, -22],
    });
    iconCache.set(key, icon);
  }
  return icon;
}

// Keeps an opened popup below the floating filter row
const POPUP_PADDING: [number, number] = [12, 76];

type Props = { obstacles: MapObstacle[]; focusId: string | null };

// Leaflet labels the close button in English and has no option for it
function PopupCloseLabel() {
  useMapEvents({
    popupopen({ popup }) {
      popup.getElement()?.querySelector(".leaflet-popup-close-button")?.setAttribute("aria-label", "Kapat");
    },
  });
  return null;
}

type InitialViewProps = Props & { openPopup: (id: string) => void };

// Shows the obstacle that was just reported, otherwise fits all obstacles once.
// A new report can arrive after the map is already on screen, so the focus is not tied to the first render.
function InitialView({ obstacles, focusId, openPopup }: InitialViewProps) {
  const map = useMap();
  const fitted = useRef(false);
  const focusedId = useRef<string | null>(null);

  useEffect(() => {
    const focused = obstacles.find((o) => o.id === focusId);
    if (focused) {
      if (focusedId.current === focused.id) return;
      focusedId.current = focused.id;
      fitted.current = true;
      map.setView([focused.lat, focused.lng], 18);
      openPopup(focused.id);
    } else if (!fitted.current && obstacles.length > 0) {
      fitted.current = true;
      map.fitBounds(
        L.latLngBounds(obstacles.map((o) => [o.lat, o.lng])),
        { padding: [40, 40], maxZoom: 16 },
      );
    }
  }, [map, obstacles, focusId, openPopup]);

  return null;
}

export default function ObstacleMap({ obstacles, focusId }: Props) {
  const markerRefs = useRef(new Map<string, L.Marker>());

  const openPopup = useCallback((id: string) => {
    markerRefs.current.get(id)?.openPopup();
  }, []);

  const markers = useMemo(
    () =>
      obstacles.map((obstacle) => {
        const type = OBSTACLE_TYPES[obstacle.type];
        const isBlocked = obstacle.passability === "blocked";
        const name = isBlocked ? `${type.label}, geçilemiyor` : type.label;
        return (
          <Marker
            key={obstacle.id}
            position={[obstacle.lat, obstacle.lng]}
            icon={obstacleIcon(obstacle.type, obstacle.isFaded, isBlocked)}
            title={name}
            alt={name}
            ref={(marker) => {
              if (marker) markerRefs.current.set(obstacle.id, marker);
              else markerRefs.current.delete(obstacle.id);
            }}
          >
            <Popup autoPanPaddingTopLeft={POPUP_PADDING}>
              <article>
                {obstacle.photoPath && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/api/photos/${obstacle.photoPath}`}
                    alt={`${type.label} fotoğrafı`}
                    className="block h-44 w-full bg-zinc-100 object-cover"
                    loading="lazy"
                  />
                )}
                <div className="space-y-2.5 p-4">
                  <p
                    className="inline-flex items-center gap-1.5 rounded-full py-1 pr-2.5 pl-1.5 text-sm font-semibold"
                    style={{ backgroundColor: `${type.color}14`, color: type.color }}
                  >
                    <span aria-hidden="true">{type.icon}</span>
                    {type.label}
                  </p>
                  {obstacle.note && <p className="text-zinc-800">{obstacle.note}</p>}
                  {obstacle.passability && <PassabilityBadge value={obstacle.passability} />}
                  {obstacle.isFaded && (
                    <p className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-[13px] font-medium text-amber-900">
                      6 saatten uzun süredir doğrulanmadı, kaldırılmış olabilir.
                    </p>
                  )}
                  <div className="text-[13px] text-zinc-500">
                    <p className="font-medium text-zinc-700">
                      {obstacle.district}, {obstacle.province}
                    </p>
                    <p>Bir kullanıcı tarafından, {formatDate(obstacle.createdAt)} tarihinde bildirildi.</p>
                  </div>
                  <Link
                    href={`/engel/${obstacle.id}`}
                    className="flex min-h-11 items-center justify-center rounded-full bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    Ayrıntılar ve belediyeye bildir
                  </Link>
                </div>
              </article>
            </Popup>
          </Marker>
        );
      }),
    [obstacles],
  );

  return (
    <TurkeyMap bounds={TURKEY_BOUNDS} className="absolute inset-0" scrollWheelZoom>
      <PopupCloseLabel />
      <LocateButton />
      {markers}
      {/* After the markers, so their popups exist when it runs */}
      <InitialView obstacles={obstacles} focusId={focusId} openPopup={openPopup} />
    </TurkeyMap>
  );
}
