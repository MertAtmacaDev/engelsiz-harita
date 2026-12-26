const HOUR_MS = 60 * 60 * 1000;

// Temporary obstacles fade after 6 hours and disappear after 24 hours.
// A "still there" confirmation restarts the 24 hours from the confirmation time.
export const TEMPORARY_LIFETIME_HOURS = 24;
export const FADE_AFTER_HOURS = 6;

// An active obstacle of the same type this close may be the one being reported
export const DUPLICATE_RADIUS_METERS = 25;

// A user can answer for the same obstacle once in this period
export const CONFIRMATION_COOLDOWN_HOURS = 24;

export const MAX_REPORTS_PER_HOUR = 10;
export const MAX_CONFIRMATIONS_PER_HOUR = 60;
export const MAX_NOTE_LENGTH = 280;

export function temporaryExpiresAt(from: Date): Date {
  return new Date(from.getTime() + TEMPORARY_LIFETIME_HOURS * HOUR_MS);
}

export function isFaded(expiresAt: Date | null, now: Date): boolean {
  if (!expiresAt) return false;
  const lastActivity = expiresAt.getTime() - TEMPORARY_LIFETIME_HOURS * HOUR_MS;
  return now.getTime() - lastActivity >= FADE_AFTER_HOURS * HOUR_MS;
}
