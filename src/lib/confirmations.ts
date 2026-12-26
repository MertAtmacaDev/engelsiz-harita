import { and, count, eq, gt, sql } from "drizzle-orm";
import { db } from "@/db";
import { confirmations, obstacles } from "@/db/schema";
import { CONFIRMATION_COOLDOWN_HOURS, MAX_CONFIRMATIONS_PER_HOUR, temporaryExpiresAt } from "./obstacle-rules";
import { isOnMap } from "./obstacles";

export type ConfirmResult = "confirmed" | "already_answered" | "own_obstacle" | "not_on_map" | "rate_limited";

// Saves a "still there" answer. A temporary obstacle gets a new 24 hours from now.
export async function confirmStillThere(obstacleId: string, userId: string): Promise<ConfirmResult> {
  return db.transaction(async (tx) => {
    // The lock makes two quick taps wait for each other, so only the first one counts
    const [obstacle] = await tx
      .select({ createdBy: obstacles.createdBy, isTemporary: obstacles.isTemporary })
      .from(obstacles)
      .where(and(eq(obstacles.id, obstacleId), isOnMap))
      .for("update");
    if (!obstacle) return "not_on_map";
    // The count appears in the complaint text, so reporters cannot raise it themselves
    if (obstacle.createdBy === userId) return "own_obstacle";

    const [recentAnswer] = await tx
      .select({ id: confirmations.id })
      .from(confirmations)
      .where(
        and(
          eq(confirmations.obstacleId, obstacleId),
          eq(confirmations.userId, userId),
          gt(confirmations.createdAt, sql`now() - make_interval(hours => ${CONFIRMATION_COOLDOWN_HOURS})`),
        ),
      )
      .limit(1);
    if (recentAnswer) return "already_answered";

    const [lastHour] = await tx
      .select({ value: count() })
      .from(confirmations)
      .where(and(eq(confirmations.userId, userId), gt(confirmations.createdAt, sql`now() - interval '1 hour'`)));
    if (lastHour.value >= MAX_CONFIRMATIONS_PER_HOUR) return "rate_limited";

    await tx.insert(confirmations).values({ obstacleId, userId, stillThere: true });
    if (obstacle.isTemporary) {
      await tx
        .update(obstacles)
        .set({ expiresAt: temporaryExpiresAt(new Date()) })
        .where(eq(obstacles.id, obstacleId));
    }
    return "confirmed";
  });
}
