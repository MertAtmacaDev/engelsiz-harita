import { headers } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { SignInButton, SignOutButton } from "./auth-buttons";

export function SiteHeader() {
  return (
    <header className="border-b border-zinc-300 dark:border-zinc-700">
      <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-4 px-4 py-2">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center text-lg font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          Engelsiz Harita
        </Link>
        {/* The session is read per request, so it streams in after the static shell */}
        <Suspense fallback={<div className="min-h-11" aria-hidden="true" />}>
          <UserMenu />
        </Suspense>
      </div>
    </header>
  );
}

async function UserMenu() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return <SignInButton />;
  }

  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-zinc-700 dark:text-zinc-300">
        {session.user.name}
      </span>
      <SignOutButton />
    </div>
  );
}
