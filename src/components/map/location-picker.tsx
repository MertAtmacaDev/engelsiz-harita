"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import type { LngLat } from "@/db/schema/postgis";
import { OSM_ATTRIBUTION, OSM_TILE_URL, TURKEY_BOUNDS } from "./map-constants";
import { TURKEY_MAP_LIMITS, TurkeyFrame } from "./turkey-frame";

const pinIcon = L.divIcon({
  className: "",
  html:
    '<svg class="location-pin" viewBox="0 0 32 44" width="36" height="48" aria-hidden="true">' +
    '<path d="M16 1C7.7 1 1 7.6 1 15.7 1 26.4 14.2 41.6 14.8 42.3a1.6 1.6 0 0 0 2.4 0C17.8 41.6 31 26.4 31 15.7 31 7.6 24.3 1 16 1Z" fill="#2563eb" stroke="#fff" stroke-width="2"/>' +
    '<circle cx="16" cy="15.5" r="5.5" fill="#fff"/></svg>',
  iconSize: [36, 48],
  iconAnchor: [18, 47],
});

type Props = {
  position: LngLat | null;
  // Bumped when a new GPS fix arrives, so the map recenters only then
  recenterKey: number;
  onChange: (position: LngLat) => void;
};

function Recenter({ position, recenterKey }: { position: LngLat | null; recenterKey: number }) {
  const map = useMap();
  useEffect(() => {
    if (position) map.setView([position.lat, position.lng], 18);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recenterKey, map]);
  return null;
}

function ClickToMove({ onChange }: { onChange: Props["onChange"] }) {
  useMapEvents({
    click(event) {
      onChange({ lng: event.latlng.lng, lat: event.latlng.lat });
    },
  });
  return null;
}

export default function LocationPicker({ position, recenterKey, onChange }: Props) {
  return (
    <MapContainer
      {...TURKEY_MAP_LIMITS}
      {...(position ? { center: [position.lat, position.lng] as [number, number], zoom: 18 } : { bounds: TURKEY_BOUNDS })}
      className="h-64 w-full rounded-xl sm:h-72"
    >
      <TileLayer attribution={OSM_ATTRIBUTION} url={OSM_TILE_URL} />
      <TurkeyFrame />
      <Recenter position={position} recenterKey={recenterKey} />
      <ClickToMove onChange={onChange} />
      {position && (
        <Marker
          position={[position.lat, position.lng]}
          icon={pinIcon}
          draggable
          title="Engelin konumu. Sürükleyerek düzeltebilirsiniz."
          alt="Engelin konumu"
          eventHandlers={{
            dragend(event) {
              const { lat, lng } = (event.target as L.Marker).getLatLng();
              onChange({ lng, lat });
            },
          }}
        />
      )}
    </MapContainer>
  );
}
