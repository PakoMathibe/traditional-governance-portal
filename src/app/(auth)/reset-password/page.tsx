import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ResetPasswordForm from "./reset-password-form";

export default async function ResetPasswordPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login?error=recovery");
  }

  return (
    <main className="min-h-screen bg-cream-50">
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-12 sm:px-8">
        <Link href="/" className="mb-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-900 text-gold-400">
            <svg
              viewBox="0 0 40 40"
              fill="none"
              className="h-7 w-7"
              aria-hidden="true"
            >
              <path
                d="M20 4 34 12v16L20 36 6 28V12L20 4Z"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <path
                d="M20 11v18M11 16l9 5 9-5M11 25l9-5 9 5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <div>
            <p className="text-lg font-bold tracking-tight text-forest-950">
              Makgotla
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-stone-500">
              Governance platform
            </p>
          </div>
        </Link>

        <div className="rounded-2xl border border-stone-200 bg-white p-8 surface-shadow">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-forest-700">
            Account security
          </p>

          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-forest-950">
            Create a new password
          </h1>

          <p className="mt-2 text-sm leading-6 text-stone-600">
            Choose a strong password for your Makgotla community account.
          </p>

          <div className="mt-8">
            <ResetPasswordForm />
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-stone-600">
          <Link
            href="/login"
            className="font-semibold text-forest-800 hover:text-forest-950"
          >
            Return to sign in
          </Link>
        </p>
      </div>
    </main>
  );
}