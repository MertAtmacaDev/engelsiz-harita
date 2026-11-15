import { customType } from "drizzle-orm/pg-core";

export type LngLat = { lng: number; lat: number };

// geography(Point, 4326): written as EWKT, read back from the EWKB hex string PostgreSQL returns
export const geographyPoint = customType<{ data: LngLat; driverData: string }>({
  dataType() {
    return "geography(Point, 4326)";
  },
  toDriver({ lng, lat }) {
    if (!isValidLngLat({ lng, lat })) {
      throw new RangeError(`Invalid coordinates: ${lng}, ${lat}`);
    }
    return `SRID=4326;POINT(${lng} ${lat})`;
  },
  fromDriver(value) {
    return parsePointEwkb(value);
  },
});

// geometry(MultiPolygon, 4326): boundaries are only used inside SQL (ST_Covers), so the raw value passes through
export const geometryMultiPolygon = customType<{ data: string; driverData: string }>({
  dataType() {
    return "geometry(MultiPolygon, 4326)";
  },
});

export function isValidLngLat({ lng, lat }: LngLat): boolean {
  return (
    Number.isFinite(lng) &&
    Number.isFinite(lat) &&
    Math.abs(lng) <= 180 &&
    Math.abs(lat) <= 90
  );
}

const EWKB_SRID_FLAG = 0x20000000;
const WKB_POINT = 1;

export function parsePointEwkb(hex: string): LngLat {
  const bytes = Buffer.from(hex, "hex");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const littleEndian = view.getUint8(0) === 1;
  const type = view.getUint32(1, littleEndian);

  if ((type & 0xff) !== WKB_POINT) {
    throw new TypeError(`Expected a point geometry, got WKB type ${type & 0xff}`);
  }

  // Byte order (1) + type (4), then an optional SRID (4) before the coordinates
  const offset = type & EWKB_SRID_FLAG ? 9 : 5;
  return {
    lng: view.getFloat64(offset, littleEndian),
    lat: view.getFloat64(offset + 8, littleEndian),
  };
}
