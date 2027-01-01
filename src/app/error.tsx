"use client";

import Link from "next/link";

export default function ApplicationError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-stone-50 px-5 py-12">
      <section role="alert" className="w-full max-w-lg rounded-2xl border border-stone-200 bg-white p-7 shadow-sm sm:p-9">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-rose-700">Something went wrong</p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">This page could not be loaded</h1>
        <p className="mt-3 text-sm leading-6 text-stone-600">Your information has not been intentionally changed by this error. You can retry the page or return to your workspace. If the problem continues, contact your system administrator.</p>
        {error.digest ? <p className="mt-4 text-xs text-stone-400">Reference: {error.digest}</p> : null}
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={() => reset()} className="rounded-lg bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700">Try again</button>
          <Link href="/" className="rounded-lg border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50">Return to home</Link>
        </div>
      </section>
    </main>
  );
}
