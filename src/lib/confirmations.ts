import { and, count, eq, gt, sql } from "drizzle-orm";
import { db } from "@/db";
import { confirmations, obstacles } from "@/db/schema";
import {
  CONFIRMATION_COOLDOWN_HOURS,
  countRemovedVotes,
  MAX_CONFIRMATIONS_PER_HOUR,
  REMOVED_VOTES_NEEDED,
  temporaryExpiresAt,
} from "./obstacle-rules";
import { isOnMap } from "./obstacles";

export type AnswerResult =
  | "confirmed"
  | "voted_removed"
  | "resolved"
  | "already_answered"
  | "own_obstacle"
  | "not_on_map"
  | "rate_limited";

// Saves a "still there" or "removed" answer.
// "Still there" gives a temporary obstacle a new 24 hours, enough "removed" answers resolve the obstacle.
export async function answerObstacle(obstacleId: string, userId: string, stillThere: boolean): Promise<AnswerResult> {
  return db.transaction(async (tx) => {
    // The lock makes parallel answers wait for each other, so each one is counted once
    const [obstacle] = await tx
      .select({ createdBy: obstacles.createdBy, isTemporary: obstacles.isTemporary })
      .from(obstacles)
      .where(and(eq(obstacles.id, obstacleId), isOnMap))
      .for("update");
    if (!obstacle) return "not_on_map";
    // The count appears in the complaint text, so reporters cannot raise it themselves
    if (stillThere && obstacle.createdBy === userId) return "own_obstacle";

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

    // clock_timestamp: now() is the start of the transaction, which can be earlier than an answer it waited for
    await tx.insert(confirmations).values({ obstacleId, userId, stillThere, createdAt: sql`clock_timestamp()` });

    if (stillThere) {
      if (obstacle.isTemporary) {
        await tx
          .update(obstacles)
          .set({ expiresAt: temporaryExpiresAt(new Date()) })
          .where(eq(obstacles.id, obstacleId));
      }
      return "confirmed";
    }

    const answers = await tx
      .select({ userId: confirmations.userId, stillThere: confirmations.stillThere, createdAt: confirmations.createdAt })
      .from(confirmations)
      .where(eq(confirmations.obstacleId, obstacleId));
    if (countRemovedVotes(answers) < REMOVED_VOTES_NEEDED) return "voted_removed";

    await tx
      .update(obstacles)
      .set({ status: "resolved", resolvedAt: new Date() })
      .where(eq(obstacles.id, obstacleId));
    return "resolved";
  });
}
