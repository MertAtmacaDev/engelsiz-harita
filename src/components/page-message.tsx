import type { ReactNode } from "react";

export const messageActionClass =
  "inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";
export const primaryActionClass = `${messageActionClass} bg-blue-600 text-white hover:bg-blue-700`;
export const secondaryActionClass = `${messageActionClass} border border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-50`;

type Props = { title: string; text: string; children: ReactNode };

// Full page message for errors and missing pages
export function PageMessage({ title, text, children }: Props) {
  return (
    <main className="flex flex-1 items-center justify-center bg-zinc-50 px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 text-center shadow-sm sm:p-8">
        <h1 className="text-xl font-semibold text-zinc-900">{title}</h1>
        <p className="mt-2 text-zinc-600">{text}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>
      </div>
    </main>
  );
}
