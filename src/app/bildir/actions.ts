"use server";

import { eq } from "drizzle-orm";
import { after } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { obstacles, users } from "@/db/schema";
import { answerObstacle, type AnswerResult } from "@/lib/confirmations";
import { fillAddress } from "@/lib/geocode";
import { MAX_NOTE_LENGTH, MAX_REPORTS_PER_HOUR, temporaryExpiresAt } from "@/lib/obstacle-rules";
import { OBSTACLE_TYPE_CODES, OBSTACLE_TYPES } from "@/lib/obstacle-types";
import { countReportsInLastHour, type DuplicateObstacle, findDistrictId, findDuplicates } from "@/lib/obstacles";
import { PASSABILITY_CODES } from "@/lib/passability";
import { PHOTO_REQUIRED, photoProblem } from "@/lib/photo-rules";
import { PhotoError, savePhoto } from "@/lib/photos";
import { isPrivacyAccepted } from "@/lib/privacy";
import { getCurrentUser } from "@/lib/session";

const LOCATION_ERROR = "Konum alınamadı. Pini haritada engelin yerine taşıyın.";
const SIGN_IN_ERROR = "Engel bildirmek için giriş yapmalısınız.";
const PRIVACY_ERROR = "Devam etmek için aydınlatma metnini ve gizlilik politikasını okuduğunuzu işaretleyin.";

const coordinate = (min: number, max: number) =>
  z
    .string({ error: LOCATION_ERROR })
    .trim()
    .min(1, LOCATION_ERROR)
    .transform(Number)
    .pipe(z.number({ error: LOCATION_ERROR }).min(min, LOCATION_ERROR).max(max, LOCATION_ERROR));

const placeSchema = z.object({
  type: z.enum(OBSTACLE_TYPE_CODES, { error: "Engel türünü seçin." }),
  lat: coordinate(-90, 90),
  lng: coordinate(-180, 180),
  // The checkbox is only on the form until the user has ticked it once
  privacy: z
    .string()
    .nullable()
    .transform((value) => value === "on"),
});

const detailsSchema = z.object({
  passability: z.enum(PASSABILITY_CODES, { error: "Geçiş durumunu listeden seçin." }).nullable(),
  photo: z.instanceof(File, { error: PHOTO_REQUIRED }).superRefine((file, context) => {
    const message = photoProblem(file);
    if (message) context.addIssue({ code: "custom", message });
  }),
  note: z
    .string()
    .trim()
    .max(MAX_NOTE_LENGTH, `Not en fazla ${MAX_NOTE_LENGTH} karakter olabilir.`)
    .optional()
    .transform((note) => note || null),
});

type ErrorState = { status: "error"; message: string };

export type CheckState = ErrorState | { status: "clear" } | { status: "duplicates"; duplicates: DuplicateObstacle[] };
export type ReportState = ErrorState | { status: "success"; id: string };
export type ConfirmState = { status: AnswerResult | "signed_out" };

function failure(message: string): ErrorState {
  return { status: "error", message };
}

// Everything that can be decided without the photo. Both steps below run it.
async function checkPlace(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) return failure(SIGN_IN_ERROR);

  const parsed = placeSchema.safeParse({
    type: formData.get("type"),
    lat: formData.get("lat"),
    lng: formData.get("lng"),
    privacy: formData.get("privacy"),
  });
  if (!parsed.success) return failure(parsed.error.issues[0].message);
  const { type, lat, lng, privacy } = parsed.data;

  if (!isPrivacyAccepted(user.privacyAcceptedAt)) {
    if (!privacy) return failure(PRIVACY_ERROR);
    await db.update(users).set({ privacyAcceptedAt: new Date() }).where(eq(users.id, user.id));
  }

  if ((await countReportsInLastHour(user.id)) >= MAX_REPORTS_PER_HOUR) {
    return failure(
      `Bir saatte en fazla ${MAX_REPORTS_PER_HOUR} bildirim yapabilirsiniz. Lütfen biraz sonra tekrar deneyin.`,
    );
  }

  const districtId = await findDistrictId({ lng, lat });
  if (!districtId) return failure("Bu bölge henüz desteklenmiyor.");

  return { status: "ok" as const, userId: user.id, type, location: { lng, lat }, districtId };
}

// First step, sent without the photo so a duplicate is found before a large upload
export async function checkReport(formData: FormData): Promise<CheckState> {
  const place = await checkPlace(formData);
  if (place.status === "error") return place;

  const duplicates = await findDuplicates(place.location, place.type, place.userId);
  return duplicates.length > 0 ? { status: "duplicates", duplicates } : { status: "clear" };
}

// Second step, once there is no duplicate or the user said it is a different obstacle
export async function reportObstacle(formData: FormData): Promise<ReportState> {
  const place = await checkPlace(formData);
  if (place.status === "error") return place;

  const parsed = detailsSchema.safeParse({
    photo: formData.get("photo"),
    note: formData.get("note") ?? undefined,
    passability: formData.get("passability"),
  });
  if (!parsed.success) return failure(parsed.error.issues[0].message);
  const { photo, note, passability } = parsed.data;

  let photoPath: string;
  try {
    photoPath = await savePhoto(photo);
  } catch (error) {
    if (!(error instanceof PhotoError)) console.error(error);
    return failure("Fotoğraf işlenemedi. Lütfen başka bir fotoğraf deneyin.");
  }

  const { isTemporary } = OBSTACLE_TYPES[place.type];
  const [created] = await db
    .insert(obstacles)
    .values({
      type: place.type,
      note,
      passability,
      location: place.location,
      districtId: place.districtId,
      photoPath,
      isTemporary,
      expiresAt: isTemporary ? temporaryExpiresAt(new Date()) : null,
      createdBy: place.userId,
    })
    .returning({ id: obstacles.id });

  // The user does not wait for the address
  after(() => fillAddress(created.id));
  return { status: "success", id: created.id };
}

export async function submitAnswer(obstacleId: string, stillThere: boolean): Promise<ConfirmState> {
  const user = await getCurrentUser();
  if (!user) return { status: "signed_out" };

  const parsed = z.object({ obstacleId: z.uuid(), stillThere: z.boolean() }).safeParse({ obstacleId, stillThere });
  if (!parsed.success) return { status: "not_on_map" };

  return { status: await answerObstacle(parsed.data.obstacleId, user.id, parsed.data.stillThere) };
}
