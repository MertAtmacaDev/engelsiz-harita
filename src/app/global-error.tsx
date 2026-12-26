"use client";

import "./globals.css";
import ErrorPage from "./error";

// Shown when the layout itself fails (e.g. the database is down), so it brings its own html and body
export default function GlobalError(props: { error: unknown; retry: () => void }) {
  return (
    <html lang="tr" className="h-full antialiased">
      <body className="flex min-h-full flex-col font-sans">
        <title>Bir sorun oluştu · Engelsiz Harita</title>
        <ErrorPage {...props} />
      </body>
    </html>
  );
}
