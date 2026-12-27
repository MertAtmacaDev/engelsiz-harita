export const REPORT_REASONS = {
  personal_data: "Yüz, plaka ya da kişisel bilgi görünüyor",
  inappropriate: "Uygunsuz fotoğraf ya da yazı",
  fake: "Sahte ya da yanıltıcı bildirim",
  other: "Başka bir neden",
} as const;

export type ReportReason = keyof typeof REPORT_REASONS;

export const REPORT_REASON_CODES = Object.keys(REPORT_REASONS) as [ReportReason, ...ReportReason[]];
