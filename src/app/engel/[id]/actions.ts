"use server";

import { z } from "zod";
import { type ComplaintResult, recordComplaint } from "@/lib/complaints";
import { type ContentReportResult, reportContent } from "@/lib/moderation";
import { REPORT_REASON_CODES } from "@/lib/report-reasons";
import { getCurrentUser } from "@/lib/session";

const reportSchema = z.object({ obstacleId: z.uuid(), reason: z.enum(REPORT_REASON_CODES) });

export async function submitComplaintSent(obstacleId: string): Promise<{ status: ComplaintResult | "signed_out" }> {
  const user = await getCurrentUser();
  if (!user) return { status: "signed_out" };

  const parsed = z.uuid().safeParse(obstacleId);
  if (!parsed.success) return { status: "not_on_map" };
  return { status: await recordComplaint(parsed.data, user.id) };
}

export async function submitContentReport(
  obstacleId: string,
  reason: string,
): Promise<{ status: ContentReportResult | "signed_out" }> {
  const user = await getCurrentUser();
  if (!user) return { status: "signed_out" };

  const parsed = reportSchema.safeParse({ obstacleId, reason });
  if (!parsed.success) return { status: "not_found" };
  return { status: await reportContent(parsed.data.obstacleId, user.id, parsed.data.reason) };
}
