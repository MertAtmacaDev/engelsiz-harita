import { and, count, desc, eq, isNotNull, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { contentReports, districts, obstacles } from "@/db/schema";
import { CONTENT_REPORTS_TO_HIDE } from "./obstacle-rules";
import type { ObstacleType } from "./obstacle-types";
import { deletePhoto } from "./photos";
import type { ReportReason } from "./report-reasons";

export type ContentReportResult = "reported" | "already_reported" | "not_found";

export async function reportContent(
  obstacleId: string,
  userId: string,
  reason: ReportReason,
): Promise<ContentReportResult> {
  return db.transaction(async (tx) => {
    const [obstacle] = await tx
      .select({ id: obstacles.id })
      .from(obstacles)
      .where(and(eq(obstacles.id, obstacleId), eq(obstacles.isHidden, false)))
      .for("update");
    if (!obstacle) return "not_found";

    const inserted = await tx
      .insert(contentReports)
      .values({ obstacleId, userId, reason })
      .onConflictDoNothing()
      .returning({ id: contentReports.id });
    if (inserted.length === 0) return "already_reported";

    // Reports of deleted accounts have no user and are not counted
    const [reports] = await tx
      .select({ value: count() })
      .from(contentReports)
      .where(and(eq(contentReports.obstacleId, obstacleId), isNotNull(contentReports.userId)));
    if (reports.value >= CONTENT_REPORTS_TO_HIDE) {
      await tx.update(obstacles).set({ isHidden: true }).where(eq(obstacles.id, obstacleId));
    }
    return "reported";
  });
}

export type ModerationItem = {
  id: string;
  type: ObstacleType;
  note: string | null;
  photoPath: string | null;
  isHidden: boolean;
  district: string;
  province: string;
  createdAt: string;
  reasons: ReportReason[];
};

// Everything that was reported or hidden, hidden ones first
export async function listModerationItems(): Promise<ModerationItem[]> {
  const reasons = sql<ReportReason[] | null>`array_agg(${contentReports.reason}::text) filter (where ${contentReports.id} is not null)`;
  const rows = await db
    .select({
      id: obstacles.id,
      type: obstacles.type,
      note: obstacles.note,
      photoPath: obstacles.photoPath,
      isHidden: obstacles.isHidden,
      district: districts.name,
      province: districts.province,
      createdAt: obstacles.createdAt,
      reasons,
    })
    .from(obstacles)
    .innerJoin(districts, eq(obstacles.districtId, districts.id))
    .leftJoin(contentReports, eq(contentReports.obstacleId, obstacles.id))
    .groupBy(obstacles.id, districts.id)
    .having(or(eq(obstacles.isHidden, true), sql`count(${contentReports.id}) > 0`))
    .orderBy(desc(obstacles.isHidden), desc(obstacles.createdAt));
  return rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString(), reasons: row.reasons ?? [] }));
}

export async function hideObstacle(id: string): Promise<void> {
  await db.update(obstacles).set({ isHidden: true }).where(eq(obstacles.id, id));
}

// The old reports are answered by this decision, so the next single report does not hide it again
export async function restoreObstacle(id: string): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.delete(contentReports).where(eq(contentReports.obstacleId, id));
    await tx.update(obstacles).set({ isHidden: false }).where(eq(obstacles.id, id));
  });
}

export async function removeObstacle(id: string): Promise<void> {
  const [removed] = await db.delete(obstacles).where(eq(obstacles.id, id)).returning({ photoPath: obstacles.photoPath });
  if (removed?.photoPath) await deletePhoto(removed.photoPath);
}
