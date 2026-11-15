"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { db } from "@/db";
import { obstacles } from "@/db/schema";
import { auth } from "@/lib/auth";
import {
  MAX_NOTE_LENGTH,
  MAX_REPORTS_PER_HOUR,
  temporaryExpiresAt,
} from "@/lib/obstacle-rules";
import { OBSTACLE_TYPE_CODES, OBSTACLE_TYPES } from "@/lib/obstacle-types";
import { countReportsInLastHour, findDistrictId } from "@/lib/obstacles";
import { ACCEPTED_PHOTO_TYPES, MAX_PHOTO_BYTES, PhotoError, savePhoto } from "@/lib/photos";

const LOCATION_ERROR = "Konum alınamadı. Pini haritada engelin yerine taşıyın.";

const coordinate = (min: number, max: number) =>
  z
    .string({ error: LOCATION_ERROR })
    .trim()
    .min(1, LOCATION_ERROR)
    .transform(Number)
    .pipe(z.number({ error: LOCATION_ERROR }).min(min, LOCATION_ERROR).max(max, LOCATION_ERROR));

const reportSchema = z.object({
  photo: z
    .instanceof(File, { error: "Bir fotoğraf seçin." })
    .refine((file) => file.size > 0, "Bir fotoğraf seçin.")
    .refine((file) => file.size <= MAX_PHOTO_BYTES, "Fotoğraf en fazla 8 MB olabilir.")
    .refine(
      (file) => ACCEPTED_PHOTO_TYPES.includes(file.type),
      "Yalnızca JPEG, PNG veya WebP fotoğraf yükleyebilirsiniz.",
    ),
  type: z.enum(OBSTACLE_TYPE_CODES, { error: "Engel türünü seçin." }),
  lat: coordinate(-90, 90),
  lng: coordinate(-180, 180),
  note: z
    .string()
    .trim()
    .max(MAX_NOTE_LENGTH, `Not en fazla ${MAX_NOTE_LENGTH} karakter olabilir.`)
    .optional()
    .transform((note) => note || null),
});

export type ReportState = { status: "idle" } | { status: "error"; message: string } | { status: "success"; id: string };

export async function reportObstacle(_previous: ReportState, formData: FormData): Promise<ReportState> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return { status: "error", message: "Engel bildirmek için giriş yapmalısınız." };
  }

  const parsed = reportSchema.safeParse({
    photo: formData.get("photo"),
    type: formData.get("type"),
    lat: formData.get("lat"),
    lng: formData.get("lng"),
    note: formData.get("note") ?? undefined,
  });
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0].message };
  }
  const { photo, type, lat, lng, note } = parsed.data;

  if ((await countReportsInLastHour(session.user.id)) >= MAX_REPORTS_PER_HOUR) {
    return {
      status: "error",
      message: "Bir saatte en fazla 10 bildirim yapabilirsiniz. Lütfen biraz sonra tekrar deneyin.",
    };
  }

  const districtId = await findDistrictId({ lng, lat });
  if (!districtId) {
    return { status: "error", message: "Bu bölge henüz desteklenmiyor." };
  }

  let photoPath: string;
  try {
    photoPath = await savePhoto(photo);
  } catch (error) {
    if (!(error instanceof PhotoError)) console.error(error);
    return { status: "error", message: "Fotoğraf işlenemedi. Lütfen başka bir fotoğraf deneyin." };
  }

  const { isTemporary } = OBSTACLE_TYPES[type];
  const [created] = await db
    .insert(obstacles)
    .values({
      type,
      note,
      location: { lng, lat },
      districtId,
      photoPath,
      isTemporary,
      expiresAt: isTemporary ? temporaryExpiresAt(new Date()) : null,
      createdBy: session.user.id,
    })
    .returning({ id: obstacles.id });

  return { status: "success", id: created.id };
}
