"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  officialSignIn,
  type OfficialLoginState,
} from "./actions";

const initialState: OfficialLoginState = {
  error: null,
};

export default function OfficialAccessPage() {
  const [state, formAction, isPending] = useActionState(
    officialSignIn,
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
            Restricted access
          </p>

          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-forest-950">
            Official sign in
          </h1>

          <p className="mt-2 text-sm leading-6 text-stone-600">
            Secure access for authorised traditional authority
            administrators and governance officials.
          </p>

          <form action={formAction} className="mt-8 space-y-5">

            <div>
              <label
                htmlFor="identifier"
                className="block text-sm font-medium text-forest-950"
              >
                Username or email address
              </label>

              <input
                id="identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                required
                placeholder="Enter your username or email"
                className="mt-2 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-forest-950 outline-none transition focus:border-forest-700 focus:ring-2 focus:ring-forest-700/20"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-forest-950"
              >
                Password
              </label>

              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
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
              {isPending ? "Verifying access..." : "Sign in securely"}
            </button>

          </form>

          <div className="mt-6 border-t border-stone-200 pt-5">
            <p className="text-xs leading-5 text-stone-500">
              Official access is restricted to accounts with an
              active, authorised governance appointment.
              Community registration does not grant official access.
            </p>
          </div>

        </div>

        <p className="mt-6 text-center text-sm text-stone-600">
          Are you a community member?
        </p>

        <Link
          href="/login"
          className="mt-2 text-center text-sm font-semibold text-forest-800 hover:text-forest-950"
        >
          Go to community sign in
        </Link>

      </div>
    </main>
  );
}