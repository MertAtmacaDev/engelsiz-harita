import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const MAX_DIMENSION = 1600;
// Checked against the decoded file, not the type the browser reported
const ACCEPTED_FORMATS = new Set(["jpeg", "png", "webp"]);
const PHOTO_NAME_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/;

export class PhotoError extends Error {}

// Uploads are runtime data, so the bundler must not try to trace this folder
function uploadDir(): string {
  return path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR ?? "uploads");
}

export function isPhotoName(name: string): boolean {
  return PHOTO_NAME_PATTERN.test(name);
}

// Returns the generated file name. User input never becomes part of the path.
export async function savePhoto(file: File): Promise<string> {
  const input = Buffer.from(await file.arrayBuffer());
  const image = sharp(input);

  const { format } = await image.metadata().catch(() => ({ format: undefined }));
  if (!format || !ACCEPTED_FORMATS.has(format)) {
    throw new PhotoError(`Unsupported image format: ${format}`);
  }

  const name = `${randomUUID()}.webp`;
  await mkdir(/*turbopackIgnore: true*/ uploadDir(), { recursive: true });
  // rotate() applies the EXIF orientation first. sharp then drops all metadata
  // (EXIF, GPS, camera details) because withMetadata() is never called.
  await image
    .rotate()
    .resize(MAX_DIMENSION, MAX_DIMENSION, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80 })
    .toFile(path.join(/*turbopackIgnore: true*/ uploadDir(), name));

  return name;
}

export async function readPhoto(name: string): Promise<Uint8Array<ArrayBuffer> | null> {
  if (!isPhotoName(name)) return null;
  try {
    const file = path.join(/*turbopackIgnore: true*/ uploadDir(), name);
    return new Uint8Array(await readFile(/*turbopackIgnore: true*/ file));
  } catch {
    return null;
  }
}

export async function deletePhoto(name: string): Promise<void> {
  if (!isPhotoName(name)) return;
  await rm(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ uploadDir(), name), { force: true });
}
