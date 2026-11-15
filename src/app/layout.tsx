import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

// latin-ext covers Turkish characters (ç, ğ, ı, İ, ö, ş, ü)
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: "Engelsiz Harita",
  description:
    "Kaldırımdaki engelleri haritada işaretleyin, topluluk doğrulasın, belediyeye hazır şikâyet metni oluşturun.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
