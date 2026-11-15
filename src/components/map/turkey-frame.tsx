"use client";

import { useEffect, useState } from "react";
import { Polygon, useMap, useMapEvents } from "react-leaflet";
import { TURKEY_BOUNDS, TURKEY_MAX_BOUNDS } from "./map-constants";
import outline from "./turkey-outline.json";

// Spread onto a MapContainer: the map cannot be panned away from Turkey.
// Quarter zoom steps let the whole country fill a phone screen instead of a fixed, too small level.
export const TURKEY_MAP_LIMITS = { maxBounds: TURKEY_MAX_BOUNDS, maxBoundsViscosity: 1, zoomSnap: 0.25 };

type Ring = [number, number][];

// GeoJSON stores [lng, lat], Leaflet expects [lat, lng]
const turkeyRings: Ring[] = (outline.coordinates as number[][][][]).map((polygon) =>
  polygon[0].map(([lng, lat]) => [lat, lng] as [number, number]),
);

// A polygon covering the world with Turkey cut out of it hides everything outside the country
const WORLD: Ring = [
  [-85, -180],
  [-85, 180],
  [85, 180],
  [85, -180],
];
const maskPositions = [WORLD, ...turkeyRings];

const maskStyle = {
  stroke: true,
  color: "#94a3b8",
  weight: 1.25,
  fillColor: "#f4f4f5",
  fillOpacity: 1,
  interactive: false,
};

// The outline is simplified (about 300 m), fine for the country view but not for streets.
// From this zoom on the user is looking at a neighbourhood, so the mask is removed.
const MASK_MAX_ZOOM = 11;

// Shows only Turkey: no zooming out past the whole country, the neighbours are covered
export function TurkeyFrame() {
  const map = useMap();
  const [zoom, setZoom] = useState(() => map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });

  useEffect(() => {
    // The lowest zoom shows all of Turkey, it depends on the screen size
    function updateMinZoom() {
      map.setMinZoom(map.getBoundsZoom(TURKEY_BOUNDS));
    }
    updateMinZoom();
    map.on("resize", updateMinZoom);
    return () => {
      map.off("resize", updateMinZoom);
    };
  }, [map]);

  return zoom < MASK_MAX_ZOOM ? <Polygon positions={maskPositions} pathOptions={maskStyle} /> : null;
}
