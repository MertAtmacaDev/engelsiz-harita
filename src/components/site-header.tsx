import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/session";
import { SignInButton, SignOutButton } from "./auth-buttons";
import { BrandMark } from "./brand-mark";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-[1100] flex h-14 shrink-0 items-center justify-between gap-4 border-b border-zinc-200 bg-white/95 px-4 backdrop-blur sm:px-6 print:hidden">
      <Link
        href="/"
        className="-ml-1 inline-flex min-h-11 items-center gap-2.5 rounded-lg px-1 text-[17px] font-semibold tracking-tight text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        <BrandMark />
        Engelsiz Harita
      </Link>
      <nav aria-label="Sayfalar" className="mr-auto hidden sm:flex">
        {[
          { href: "/liste", label: "Liste" },
          { href: "/istatistik", label: "İstatistik" },
        ].map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            className="inline-flex min-h-11 items-center rounded-full px-3 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            {label}
          </Link>
        ))}
      </nav>
      {/* The session is read per request, so it streams in after the static shell */}
      <Suspense fallback={<div className="h-11 w-28" aria-hidden="true" />}>
        <UserMenu />
      </Suspense>
    </header>
  );
}

async function UserMenu() {
  const user = await getCurrentUser();

  if (!user) {
    return <SignInButton compact />;
  }

  const initial = user.name.trim().charAt(0).toLocaleUpperCase("tr-TR") || "?";

  return (
    <div className="flex items-center gap-1">
      <Link
        href="/hesabim"
        className="inline-flex min-h-11 items-center gap-2 rounded-full px-1.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:pr-3"
      >
        <span
          aria-hidden="true"
          className="flex size-9 items-center justify-center rounded-full bg-blue-50 font-semibold text-blue-700"
        >
          {initial}
        </span>
        Hesabım
      </Link>
      <span className="hidden sm:inline">
        <SignOutButton />
      </span>
    </div>
  );
}
