"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

const buttonClass =
  "inline-flex min-h-11 items-center rounded-md px-4 text-base font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-60";

export function SignInButton() {
  const [pending, setPending] = useState(false);

  async function handleClick() {
    setPending(true);
    // Redirects to Google on success
    const { error } = await authClient.signIn.social({ provider: "google" });
    if (error) {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      className={`${buttonClass} bg-blue-700 text-white hover:bg-blue-800`}
    >
      {pending ? "Yönlendiriliyor…" : "Google ile giriş yap"}
    </button>
  );
}

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function handleClick() {
    setPending(true);
    await authClient.signOut();
    router.refresh();
    setPending(false);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      className={`${buttonClass} border border-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800`}
    >
      {pending ? "Çıkış yapılıyor…" : "Çıkış yap"}
    </button>
  );
}
