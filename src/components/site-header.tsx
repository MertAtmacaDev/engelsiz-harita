import { headers } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { SignInButton, SignOutButton } from "./auth-buttons";
import { BrandMark } from "./brand-mark";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-[1100] flex h-14 shrink-0 items-center justify-between gap-4 border-b border-zinc-200 bg-white/95 px-4 backdrop-blur sm:px-6">
      <Link
        href="/"
        className="-ml-1 inline-flex min-h-11 items-center gap-2.5 rounded-lg px-1 text-[17px] font-semibold tracking-tight text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        <BrandMark />
        Engelsiz Harita
      </Link>
      {/* The session is read per request, so it streams in after the static shell */}
      <Suspense fallback={<div className="h-11 w-28" aria-hidden="true" />}>
        <UserMenu />
      </Suspense>
    </header>
  );
}

async function UserMenu() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return <SignInButton compact />;
  }

  const initial = session.user.name.trim().charAt(0).toLocaleUpperCase("tr-TR") || "?";

  return (
    <div className="flex items-center gap-2">
      <span
        aria-hidden="true"
        className="flex size-9 items-center justify-center rounded-full bg-blue-50 text-sm font-semibold text-blue-700"
      >
        {initial}
      </span>
      <span className="hidden max-w-40 truncate text-sm font-medium text-zinc-700 sm:inline">
        {session.user.name}
      </span>
      <SignOutButton />
    </div>
  );
}
