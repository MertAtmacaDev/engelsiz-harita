"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { hideObstacle, removeObstacle, restoreObstacle } from "@/lib/moderation";
import { getCurrentUser } from "@/lib/session";

const moderationSchema = z.object({ id: z.uuid(), action: z.enum(["hide", "restore", "delete"]) });

const ACTIONS = { hide: hideObstacle, restore: restoreObstacle, delete: removeObstacle };

export async function moderate(formData: FormData): Promise<void> {
  // Checked here again, a server action can be called without opening the page
  const user = await getCurrentUser();
  if (user?.role !== "admin") return;

  const parsed = moderationSchema.safeParse({ id: formData.get("id"), action: formData.get("action") });
  if (!parsed.success) return;
  await ACTIONS[parsed.data.action](parsed.data.id);
  refresh();
}
