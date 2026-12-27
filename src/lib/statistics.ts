import { and, asc, count, desc, eq, gte, lt, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { complaints, confirmations, districts, obstacles } from "@/db/schema";
import { obstacleState, type ObstacleState } from "./obstacle-rules";
import type { ObstacleType } from "./obstacle-types";

export type StatisticsFilter = { province?: string; from?: Date; to?: Date };

export type Statistics = {
  total: number;
  resolved: number;
  confirmations: number;
  // Obstacles somebody complained about to the municipality
  complained: number;
  // ...and that were removed after the first complaint
  resolvedAfterComplaint: number;
  byType: { type: ObstacleType; total: number; resolved: number }[];
  byDistrict: { province: string; district: string; total: number; complained: number; resolved: number }[];
};

const resolvedCount = sql<number>`count(*) filter (where ${obstacles.status} = 'resolved')`.mapWith(Number);

const firstComplaint = sql`(select min(${complaints.createdAt}) from ${complaints} where ${complaints.obstacleId} = ${obstacles.id})`;
const complainedCount = sql<number>`count(*) filter (where ${firstComplaint} is not null)`.mapWith(Number);
const resolvedAfterComplaintCount =
  sql<number>`count(*) filter (where ${obstacles.resolvedAt} > ${firstComplaint})`.mapWith(Number);

// Obstacles hidden by moderation are not counted
function reportedWithin({ province, from, to }: StatisticsFilter): SQL | undefined {
  return and(
    eq(obstacles.isHidden, false),
    province ? eq(districts.province, province) : undefined,
    from ? gte(obstacles.createdAt, from) : undefined,
    to ? lt(obstacles.createdAt, to) : undefined,
  );
}

export async function getStatistics(filter: StatisticsFilter): Promise<Statistics> {
  const where = reportedWithin(filter);
  const [byType, byDistrict, [answers], [results]] = await Promise.all([
    db
      .select({ type: obstacles.type, total: count(), resolved: resolvedCount })
      .from(obstacles)
      .innerJoin(districts, eq(obstacles.districtId, districts.id))
      .where(where)
      .groupBy(obstacles.type)
      .orderBy(desc(count()), asc(obstacles.type)),
    db
      .select({ province: districts.province, district: districts.name, total: count(), complained: complainedCount, resolved: resolvedCount })
      .from(obstacles)
      .innerJoin(districts, eq(obstacles.districtId, districts.id))
      .where(where)
      .groupBy(districts.province, districts.name)
      .orderBy(desc(count()), asc(districts.province), asc(districts.name)),
    db
      .select({ value: count() })
      .from(confirmations)
      .innerJoin(obstacles, eq(confirmations.obstacleId, obstacles.id))
      .innerJoin(districts, eq(obstacles.districtId, districts.id))
      .where(and(where, eq(confirmations.stillThere, true))),
    db
      .select({ resolvedAfterComplaint: resolvedAfterComplaintCount })
      .from(obstacles)
      .innerJoin(districts, eq(obstacles.districtId, districts.id))
      .where(where),
  ]);

  return {
    total: byType.reduce((sum, row) => sum + row.total, 0),
    resolved: byType.reduce((sum, row) => sum + row.resolved, 0),
    confirmations: answers.value,
    complained: byDistrict.reduce((sum, row) => sum + row.complained, 0),
    resolvedAfterComplaint: results.resolvedAfterComplaint,
    byType,
    byDistrict,
  };
}

// Provinces that have at least one obstacle, for the filter
export async function listReportedProvinces(): Promise<string[]> {
  const rows = await db
    .selectDistinct({ province: districts.province })
    .from(obstacles)
    .innerJoin(districts, eq(obstacles.districtId, districts.id))
    .where(eq(obstacles.isHidden, false));
  return rows.map((row) => row.province).sort((a, b) => a.localeCompare(b, "tr"));
}

export type ReportRow = {
  id: string;
  type: ObstacleType;
  place: string;
  createdAt: string;
  state: ObstacleState;
};

export async function listReportRows(filter: StatisticsFilter): Promise<ReportRow[]> {
  const rows = await db
    .select({
      id: obstacles.id,
      type: obstacles.type,
      address: obstacles.address,
      district: districts.name,
      province: districts.province,
      createdAt: obstacles.createdAt,
      status: obstacles.status,
      isHidden: obstacles.isHidden,
      expiresAt: obstacles.expiresAt,
    })
    .from(obstacles)
    .innerJoin(districts, eq(obstacles.districtId, districts.id))
    .where(reportedWithin(filter))
    .orderBy(asc(districts.province), asc(districts.name), asc(obstacles.createdAt));

  const now = new Date();
  return rows.map(({ id, type, address, district, province, createdAt, ...rest }) => ({
    id,
    type,
    place: address ?? `${district}, ${province}`,
    createdAt: createdAt.toISOString(),
    state: obstacleState(rest, now),
  }));
}
