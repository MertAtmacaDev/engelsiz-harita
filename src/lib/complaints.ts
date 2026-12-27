import { and, count, eq, gt, sql } from "drizzle-orm";
import { db } from "@/db";
import { complaints, obstacles } from "@/db/schema";
import { MAX_COMPLAINTS_PER_HOUR } from "./obstacle-rules";
import { isOnMap } from "./obstacles";

export type ComplaintResult = "recorded" | "already_recorded" | "not_on_map" | "rate_limited";

// The user says they sent the complaint. Each user counts once per obstacle.
export async function recordComplaint(obstacleId: string, userId: string): Promise<ComplaintResult> {
  const [obstacle] = await db
    .select({ id: obstacles.id })
    .from(obstacles)
    .where(and(eq(obstacles.id, obstacleId), isOnMap));
  if (!obstacle) return "not_on_map";

  const [lastHour] = await db
    .select({ value: count() })
    .from(complaints)
    .where(and(eq(complaints.userId, userId), gt(complaints.createdAt, sql`now() - interval '1 hour'`)));
  if (lastHour.value >= MAX_COMPLAINTS_PER_HOUR) return "rate_limited";

  const inserted = await db
    .insert(complaints)
    .values({ obstacleId, userId })
    .onConflictDoNothing()
    .returning({ id: complaints.id });
  return inserted.length > 0 ? "recorded" : "already_recorded";
}
