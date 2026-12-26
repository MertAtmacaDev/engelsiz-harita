"use client";

import { MapContainer, type MapContainerProps, TileLayer, ZoomControl } from "react-leaflet";
import { useRemountKey } from "@/lib/use-remount-key";
import { OSM_ATTRIBUTION, OSM_TILE_URL } from "./map-constants";
import { TURKEY_MAP_LIMITS, TurkeyFrame } from "./turkey-frame";

// The base map shared by the main map and the location picker
export function TurkeyMap({ children, ...options }: MapContainerProps) {
  const remountKey = useRemountKey();
  return (
    <MapContainer key={remountKey} {...TURKEY_MAP_LIMITS} zoomControl={false} {...options}>
      <ZoomControl position="bottomright" zoomInTitle="Yakınlaştır" zoomOutTitle="Uzaklaştır" />
      <TileLayer attribution={OSM_ATTRIBUTION} url={OSM_TILE_URL} />
      <TurkeyFrame />
      {children}
    </MapContainer>
  );
}
