"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";
import { users } from "@/db/schema";
import { auth } from "@/lib/auth";
import { getCurrentUser } from "@/lib/session";

// Sessions and Google tokens are deleted with the user. Reports and answers stay without an owner
// (the foreign keys set created_by and user_id to null).
export async function deleteAccount(): Promise<{ deleted: boolean }> {
  const user = await getCurrentUser();
  if (!user) return { deleted: false };

  // First sign out, so the cookie is cleared while the session still exists
  await auth.api.signOut({ headers: await headers() });
  await db.delete(users).where(eq(users.id, user.id));
  return { deleted: true };
}
