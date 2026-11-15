"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useMemo, useRef } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap, ZoomControl } from "react-leaflet";
import type { MapObstacle } from "@/lib/obstacles";
import { OBSTACLE_TYPES, type ObstacleType } from "@/lib/obstacle-types";
import { OSM_ATTRIBUTION, OSM_TILE_URL, TURKEY_BOUNDS } from "./map-constants";
import { TURKEY_MAP_LIMITS, TurkeyFrame } from "./turkey-frame";

const iconCache = new Map<string, L.DivIcon>();

function obstacleIcon(type: ObstacleType, faded: boolean): L.DivIcon {
  const key = `${type}-${faded}`;
  let icon = iconCache.get(key);
  if (!icon) {
    const { icon: symbol, color } = OBSTACLE_TYPES[type];
    icon = L.divIcon({
      className: "",
      html: `<span class="obstacle-marker${faded ? " obstacle-marker--faded" : ""}" style="--marker-color:${color}">${symbol}</span>`,
      iconSize: [40, 40],
      iconAnchor: [20, 20],
      popupAnchor: [0, -20],
    });
    iconCache.set(key, icon);
  }
  return icon;
}

const dateFormat = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric" });

function FitToObstacles({ obstacles, focusId }: { obstacles: MapObstacle[]; focusId: string | null }) {
  const map = useMap();
  const done = useRef(false);

  useEffect(() => {
    if (done.current) return;
    done.current = true;
    const focused = obstacles.find((o) => o.id === focusId);
    if (focused) {
      map.setView([focused.lat, focused.lng], 18);
    } else if (obstacles.length > 0) {
      map.fitBounds(
        L.latLngBounds(obstacles.map((o) => [o.lat, o.lng])),
        { padding: [40, 40], maxZoom: 16 },
      );
    }
  }, [map, obstacles, focusId]);

  return null;
}

type Props = { obstacles: MapObstacle[]; focusId: string | null };

export default function ObstacleMap({ obstacles, focusId }: Props) {
  const markerRefs = useRef(new Map<string, L.Marker>());

  // Open the popup of an obstacle that was just reported
  useEffect(() => {
    if (!focusId) return;
    const timer = setTimeout(() => markerRefs.current.get(focusId)?.openPopup(), 300);
    return () => clearTimeout(timer);
  }, [focusId]);

  const markers = useMemo(
    () =>
      obstacles.map((obstacle) => {
        const type = OBSTACLE_TYPES[obstacle.type];
        return (
          <Marker
            key={obstacle.id}
            position={[obstacle.lat, obstacle.lng]}
            icon={obstacleIcon(obstacle.type, obstacle.isFaded)}
            title={type.label}
            alt={type.label}
            ref={(marker) => {
              if (marker) markerRefs.current.set(obstacle.id, marker);
              else markerRefs.current.delete(obstacle.id);
            }}
          >
            <Popup>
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
                  {obstacle.isFaded && (
                    <p className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-[13px] font-medium text-amber-900">
                      6 saatten uzun süredir doğrulanmadı, kaldırılmış olabilir.
                    </p>
                  )}
                  <div className="text-[13px] text-zinc-500">
                    <p className="font-medium text-zinc-700">
                      {obstacle.district}, {obstacle.province}
                    </p>
                    <p>Bir kullanıcı tarafından, {dateFormat.format(new Date(obstacle.createdAt))} tarihinde bildirildi.</p>
                  </div>
                </div>
              </article>
            </Popup>
          </Marker>
        );
      }),
    [obstacles],
  );

  return (
    <MapContainer
      {...TURKEY_MAP_LIMITS}
      bounds={TURKEY_BOUNDS}
      className="absolute inset-0"
      scrollWheelZoom
      zoomControl={false}
    >
      <ZoomControl position="bottomright" />
      <TileLayer attribution={OSM_ATTRIBUTION} url={OSM_TILE_URL} />
      <TurkeyFrame />
      <FitToObstacles obstacles={obstacles} focusId={focusId} />
      {markers}
    </MapContainer>
  );
}
