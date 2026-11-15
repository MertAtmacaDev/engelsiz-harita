import type { LatLngBoundsExpression } from "leaflet";

// The country's own extent (from the district boundaries), used for the first view
export const TURKEY_BOUNDS: LatLngBoundsExpression = [
  [35.8, 25.6],
  [42.1, 44.8],
];
// A little room around it, the map cannot be panned beyond this
export const TURKEY_MAX_BOUNDS: LatLngBoundsExpression = [
  [34.3, 23.5],
  [43.6, 46.9],
];
export const OSM_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
export const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> katkıcıları';
