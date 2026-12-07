"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  requestPasswordReset,
  type RecoveryState,
} from "./actions";

const initialState: RecoveryState = {
  success: false,
  error: null,
};

export default function ForgotPasswordPage() {
  const [state, formAction, isPending] = useActionState(
    requestPasswordReset,
    initialState
  );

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
            Account recovery
          </p>

          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-forest-950">
            Forgot your password?
          </h1>

          <p className="mt-2 text-sm leading-6 text-stone-600">
            Enter the email address associated with your community account.
            We will send you a secure password reset link if an eligible
            account exists.
          </p>

          {state.success ? (
            <div
              role="status"
              className="mt-8 rounded-lg border border-emerald-200 bg-emerald-50 p-4"
            >
              <p className="text-sm font-semibold text-emerald-900">
                Check your email
              </p>
              <p className="mt-2 text-sm leading-6 text-emerald-800">
                If an account exists for that email address, you will receive
                instructions to reset your password. Check your inbox and
                spam folder.
              </p>
            </div>
          ) : (
            <form action={formAction} className="mt-8 space-y-5">
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-forest-950"
                >
                  Email address
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  required
                  placeholder="Enter your registered email"
                  className="mt-2 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-forest-950 outline-none transition focus:border-forest-700 focus:ring-2 focus:ring-forest-700/20"
                />
              </div>

              {state.error ? (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
                >
                  {state.error}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={isPending}
                className="w-full rounded-lg bg-forest-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-forest-800 focus-visible:outline-gold-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isPending ? "Sending instructions..." : "Send reset link"}
              </button>
            </form>
          )}
        </div>

        <p className="mt-6 text-center text-sm text-stone-600">
          Remember your password?{" "}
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