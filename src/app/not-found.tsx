import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-stone-50 px-5 py-12">
      <section className="w-full max-w-lg rounded-2xl border border-stone-200 bg-white p-7 text-center shadow-sm sm:p-9">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">404 · Page not found</p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">We could not find that page</h1>
        <p className="mt-3 text-sm leading-6 text-stone-600">The address may have changed, or you may not have a link to this page. Return to Makgotla and open the section you need.</p>
        <Link href="/" className="mt-6 inline-flex rounded-lg bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700">Return to Makgotla</Link>
      </section>
    </main>
  );
}
