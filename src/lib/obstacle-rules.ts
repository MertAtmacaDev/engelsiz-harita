const HOUR_MS = 60 * 60 * 1000;

// Temporary obstacles fade after 6 hours and disappear after 24 hours.
// A "still there" confirmation restarts the 24 hours from the confirmation time.
export const TEMPORARY_LIFETIME_HOURS = 24;
export const FADE_AFTER_HOURS = 6;

// An active obstacle of the same type this close may be the one being reported
export const DUPLICATE_RADIUS_METERS = 25;

// A user can answer for the same obstacle once in this period
export const CONFIRMATION_COOLDOWN_HOURS = 24;

// This many different users must say "removed" before an obstacle leaves the map
export const REMOVED_VOTES_NEEDED = 3;

// Reports of inappropriate content from this many different users hide an obstacle until an admin decides
export const CONTENT_REPORTS_TO_HIDE = 3;

export const MAX_REPORTS_PER_HOUR = 10;
export const MAX_CONFIRMATIONS_PER_HOUR = 60;
export const MAX_COMPLAINTS_PER_HOUR = 10;
export const MAX_NOTE_LENGTH = 280;

export function temporaryExpiresAt(from: Date): Date {
  return new Date(from.getTime() + TEMPORARY_LIFETIME_HOURS * HOUR_MS);
}

export type Answer = { userId: string | null; stillThere: boolean; createdAt: Date };

// Different users who said "removed" after the last "still there". One "still there" starts the count again.
// Answers of deleted accounts have no user, so they cannot be told apart and are not counted.
export function countRemovedVotes(answers: Answer[]): number {
  const lastStillThere = Math.max(0, ...answers.filter((a) => a.stillThere).map((a) => a.createdAt.getTime()));
  const voters = answers.filter((a) => !a.stillThere && a.userId && a.createdAt.getTime() > lastStillThere);
  return new Set(voters.map((a) => a.userId)).size;
}

// Different users who said "still there". This number appears in the complaint text.
export function countConfirmations(answers: Answer[]): number {
  const confirmations = answers.filter((a) => a.stillThere);
  const withoutUser = confirmations.filter((a) => !a.userId).length;
  return new Set(confirmations.flatMap((a) => a.userId ?? [])).size + withoutUser;
}

// "faded" is still on the map, but nobody has confirmed it for a while
export type ObstacleState = "active" | "faded" | "expired" | "resolved" | "hidden";

export function obstacleState(
  obstacle: { status: "active" | "resolved"; isHidden: boolean; expiresAt: Date | null },
  now: Date,
): ObstacleState {
  if (obstacle.isHidden) return "hidden";
  if (obstacle.status === "resolved") return "resolved";
  if (obstacle.expiresAt && obstacle.expiresAt <= now) return "expired";
  return isFaded(obstacle.expiresAt, now) ? "faded" : "active";
}

export function isFaded(expiresAt: Date | null, now: Date): boolean {
  if (!expiresAt) return false;
  const lastActivity = expiresAt.getTime() - TEMPORARY_LIFETIME_HOURS * HOUR_MS;
  return now.getTime() - lastActivity >= FADE_AFTER_HOURS * HOUR_MS;
}
