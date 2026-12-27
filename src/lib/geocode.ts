import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { districts, geocodeCache, obstacles } from "@/db/schema";

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/reverse";
// The usage policy asks for an identifying User-Agent and at most one request per second
const USER_AGENT = "EngelsizHarita/1.0";
const REQUEST_GAP_MS = 1100;

const responseSchema = z.object({
  address: z
    .object({
      road: z.string().optional(),
      pedestrian: z.string().optional(),
      neighbourhood: z.string().optional(),
      quarter: z.string().optional(),
      suburb: z.string().optional(),
      village: z.string().optional(),
    })
    .optional(),
});

let queue: Promise<unknown> = Promise.resolve();

// Requests wait for each other, with a pause after each one
function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const result = queue.then(task);
  queue = result.catch(() => {}).then(() => new Promise((resolve) => setTimeout(resolve, REQUEST_GAP_MS)));
  return result;
}

async function requestStreet(lat: number, lng: number): Promise<string | null> {
  const query = new URLSearchParams({
    format: "jsonv2",
    lat: String(lat),
    lon: String(lng),
    zoom: "18",
    addressdetails: "1",
    "accept-language": "tr",
  });
  const response = await fetch(`${NOMINATIM_URL}?${query}`, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Nominatim answered ${response.status}`);

  const { address } = responseSchema.parse(await response.json());
  const area = address?.neighbourhood ?? address?.quarter ?? address?.suburb ?? address?.village;
  return [area, address?.road ?? address?.pedestrian].filter(Boolean).join(", ") || null;
}

async function findStreet(lat: number, lng: number): Promise<string | null> {
  const key = { lat: Number(lat.toFixed(4)), lng: Number(lng.toFixed(4)) };
  const [cached] = await db
    .select({ address: geocodeCache.address })
    .from(geocodeCache)
    .where(and(eq(geocodeCache.lat, key.lat), eq(geocodeCache.lng, key.lng)));
  if (cached) return cached.address;

  const address = await enqueue(() => requestStreet(key.lat, key.lng));
  await db.insert(geocodeCache).values({ ...key, address }).onConflictDoNothing();
  return address;
}

// Runs in the background after a report is saved. When it fails the obstacle just has no street address.
export async function fillAddress(obstacleId: string): Promise<void> {
  try {
    const [obstacle] = await db
      .select({ location: obstacles.location, district: districts.name, province: districts.province })
      .from(obstacles)
      .innerJoin(districts, eq(obstacles.districtId, districts.id))
      .where(and(eq(obstacles.id, obstacleId), isNull(obstacles.address)));
    if (!obstacle) return;

    const street = await findStreet(obstacle.location.lat, obstacle.location.lng);
    if (!street) return;
    await db
      .update(obstacles)
      .set({ address: `${street}, ${obstacle.district}, ${obstacle.province}` })
      .where(eq(obstacles.id, obstacleId));
  } catch (error) {
    console.error("Could not fill the address", error);
  }
}
