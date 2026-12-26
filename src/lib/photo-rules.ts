// Shared by the form (instant feedback) and the server (the check that counts)
export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
export const ACCEPTED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

export const PHOTO_REQUIRED = "Bir fotoğraf seçin.";

// Returns the message to show, or null when the file can be uploaded
export function photoProblem(file: { size: number; type: string }): string | null {
  if (file.size === 0) return PHOTO_REQUIRED;
  if (file.size > MAX_PHOTO_BYTES) return "Fotoğraf en fazla 8 MB olabilir. Daha küçük bir fotoğraf seçin.";
  if (!ACCEPTED_PHOTO_TYPES.includes(file.type)) return "Yalnızca JPEG, PNG veya WebP fotoğraf yükleyebilirsiniz.";
  return null;
}
