import { and, count, desc, eq, gt, isNull, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { complaints, confirmations, districts, municipalities, obstacles } from "@/db/schema";
import type { LngLat } from "@/db/schema/postgis";
import {
  countConfirmations,
  countRemovedVotes,
  DUPLICATE_RADIUS_METERS,
  isFaded,
  obstacleState,
  type ObstacleState,
} from "./obstacle-rules";
import type { ObstacleType } from "./obstacle-types";
import type { Passability } from "./passability";

// Points in a small gap between simplified neighbouring boundaries go to the nearest district (about 100 m)
const NEAREST_DISTRICT_MAX_DEGREES = 0.001;
const MAP_OBSTACLE_LIMIT = 2000;
const DUPLICATE_LIMIT = 3;

// Active, not hidden by moderation, and not past its 24 hours when it is temporary
export const isOnMap = and(
  eq(obstacles.status, "active"),
  eq(obstacles.isHidden, false),
  or(isNull(obstacles.expiresAt), gt(obstacles.expiresAt, sql`now()`)),
);

export type MapObstacle = {
  id: string;
  type: ObstacleType;
  lng: number;
  lat: number;
  note: string | null;
  photoPath: string | null;
  passability: Passability | null;
  district: string;
  province: string;
  createdAt: string;
  isFaded: boolean;
};

export type DuplicateObstacle = {
  id: string;
  type: ObstacleType;
  note: string | null;
  photoPath: string | null;
  passability: Passability | null;
  createdAt: string;
  distanceMeters: number;
  // The user reported it, so they cannot confirm it
  isOwn: boolean;
};

export type OwnReport = {
  id: string;
  type: ObstacleType;
  note: string | null;
  photoPath: string | null;
  district: string;
  province: string;
  createdAt: string;
  state: ObstacleState;
};

export type ObstacleDetail = {
  id: string;
  type: ObstacleType;
  note: string | null;
  photoPath: string | null;
  passability: Passability | null;
  address: string | null;
  lng: number;
  lat: number;
  district: string;
  province: string;
  municipality: { name: string; email: string | null; webFormUrl: string | null };
  createdAt: string;
  state: ObstacleState;
  isOwn: boolean;
  confirmations: number;
  removedVotes: number;
  complaints: { total: number; firstAt: string | null; isMine: boolean };
};

// Returns null for a missing obstacle and for one hidden by moderation
export async function getObstacle(id: string, userId: string | null): Promise<ObstacleDetail | null> {
  const [row] = await db
    .select({ obstacle: obstacles, district: districts.name, province: districts.province, municipality: municipalities })
    .from(obstacles)
    .innerJoin(districts, eq(obstacles.districtId, districts.id))
    .innerJoin(municipalities, eq(districts.municipalityId, municipalities.id))
    .where(and(eq(obstacles.id, id), eq(obstacles.isHidden, false)));
  if (!row) return null;

  const answers = await db
    .select({ userId: confirmations.userId, stillThere: confirmations.stillThere, createdAt: confirmations.createdAt })
    .from(confirmations)
    .where(eq(confirmations.obstacleId, id));

  const sent = await db
    .select({ userId: complaints.userId, createdAt: complaints.createdAt })
    .from(complaints)
    .where(eq(complaints.obstacleId, id))
    .orderBy(complaints.createdAt);

  const { obstacle, district, province, municipality } = row;
  return {
    id: obstacle.id,
    type: obstacle.type,
    note: obstacle.note,
    photoPath: obstacle.photoPath,
    passability: obstacle.passability,
    address: obstacle.address,
    lng: obstacle.location.lng,
    lat: obstacle.location.lat,
    district,
    province,
    municipality: { name: municipality.name, email: municipality.email, webFormUrl: municipality.webFormUrl },
    createdAt: obstacle.createdAt.toISOString(),
    state: obstacleState(obstacle, new Date()),
    isOwn: userId !== null && obstacle.createdBy === userId,
    confirmations: countConfirmations(answers),
    removedVotes: countRemovedVotes(answers),
    complaints: {
      total: sent.length,
      firstAt: sent[0]?.createdAt.toISOString() ?? null,
      isMine: userId !== null && sent.some((complaint) => complaint.userId === userId),
    },
  };
}

export async function listOwnReports(userId: string): Promise<OwnReport[]> {
  const rows = await db
    .select({
      id: obstacles.id,
      type: obstacles.type,
      note: obstacles.note,
      photoPath: obstacles.photoPath,
      status: obstacles.status,
      isHidden: obstacles.isHidden,
      expiresAt: obstacles.expiresAt,
      createdAt: obstacles.createdAt,
      district: districts.name,
      province: districts.province,
    })
    .from(obstacles)
    .innerJoin(districts, eq(obstacles.districtId, districts.id))
    .where(eq(obstacles.createdBy, userId))
    .orderBy(desc(obstacles.createdAt));

  const now = new Date();
  return rows.map(({ status, isHidden, expiresAt, createdAt, ...rest }) => ({
    ...rest,
    createdAt: createdAt.toISOString(),
    state: obstacleState({ status, isHidden, expiresAt }, now),
  }));
}

export async function findDistrictId({ lng, lat }: LngLat): Promise<number | null> {
  const point = sql`ST_SetSRID(ST_MakePoint(${lng}::float8, ${lat}::float8), 4326)`;

  const [covering] = await db
    .select({ id: districts.id })
    .from(districts)
    .where(sql`ST_Covers(${districts.boundary}, ${point})`)
    .limit(1);
  if (covering) return covering.id;

  const [nearest] = await db
    .select({ id: districts.id })
    .from(districts)
    .where(sql`ST_DWithin(${districts.boundary}, ${point}, ${NEAREST_DISTRICT_MAX_DEGREES})`)
    .orderBy(sql`${districts.boundary} <-> ${point}`)
    .limit(1);
  return nearest?.id ?? null;
}

// Obstacles of the same type around the point, nearest first
export async function findDuplicates(
  { lng, lat }: LngLat,
  type: ObstacleType,
  userId: string,
): Promise<DuplicateObstacle[]> {
  const point = sql`ST_SetSRID(ST_MakePoint(${lng}::float8, ${lat}::float8), 4326)::geography`;
  const distance = sql<number>`ST_Distance(${obstacles.location}, ${point})`;

  const rows = await db
    .select({
      id: obstacles.id,
      type: obstacles.type,
      note: obstacles.note,
      photoPath: obstacles.photoPath,
      passability: obstacles.passability,
      createdAt: obstacles.createdAt,
      createdBy: obstacles.createdBy,
      distance,
    })
    .from(obstacles)
    .where(
      and(
        isOnMap,
        eq(obstacles.type, type),
        sql`ST_DWithin(${obstacles.location}, ${point}, ${DUPLICATE_RADIUS_METERS})`,
      ),
    )
    .orderBy(distance)
    .limit(DUPLICATE_LIMIT);

  return rows.map(({ createdAt, createdBy, distance, ...rest }) => ({
    ...rest,
    createdAt: createdAt.toISOString(),
    distanceMeters: Math.round(distance),
    isOwn: createdBy === userId,
  }));
}

export async function countReportsInLastHour(userId: string): Promise<number> {
  const [row] = await db
    .select({ value: count() })
    .from(obstacles)
    .where(
      and(
        eq(obstacles.createdBy, userId),
        gt(obstacles.createdAt, sql`now() - interval '1 hour'`),
      ),
    );
  return row.value;
}

export async function listMapObstacles(): Promise<MapObstacle[]> {
  const rows = await db
    .select({
      id: obstacles.id,
      type: obstacles.type,
      location: obstacles.location,
      note: obstacles.note,
      photoPath: obstacles.photoPath,
      passability: obstacles.passability,
      expiresAt: obstacles.expiresAt,
      createdAt: obstacles.createdAt,
      district: districts.name,
      province: districts.province,
    })
    .from(obstacles)
    .innerJoin(districts, eq(obstacles.districtId, districts.id))
    .where(isOnMap)
    .orderBy(desc(obstacles.createdAt))
    .limit(MAP_OBSTACLE_LIMIT);

  const now = new Date();
  return rows.map(({ location, expiresAt, createdAt, ...rest }) => ({
    ...rest,
    lng: location.lng,
    lat: location.lat,
    createdAt: createdAt.toISOString(),
    isFaded: isFaded(expiresAt, now),
  }));
}

export async function isPhotoPublic(photoPath: string): Promise<boolean> {
  const [row] = await db
    .select({ id: obstacles.id })
    .from(obstacles)
    .where(and(eq(obstacles.photoPath, photoPath), eq(obstacles.isHidden, false)))
    .limit(1);
  return Boolean(row);
}
