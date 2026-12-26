export const DATA_CONTROLLER = "Mert Atmaca";

// Shown on the privacy pages. Must be set before the site goes live (KVKK requires a way to apply).
export const CONTACT_EMAIL: string | null = null;

// Change this when the meaning of the texts changes. Everyone is then asked again at their next report.
export const PRIVACY_UPDATED_AT = "2026-12-26";

export const PRIVACY_NOTICE_PATH = "/aydinlatma-metni";
export const PRIVACY_POLICY_PATH = "/gizlilik";

export function isPrivacyAccepted(acceptedAt: Date | null | undefined): boolean {
  return Boolean(acceptedAt && acceptedAt >= new Date(PRIVACY_UPDATED_AT));
}
