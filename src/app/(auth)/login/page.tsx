"use client";

import { useActionState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { signIn, type LoginState } from "./actions";

const initialState: LoginState = { error: null };

function LoginForm() {
  const [state, formAction, isPending] = useActionState(
    signIn,
    initialState
  );

  const searchParams = useSearchParams();
  const status = searchParams.get("status");
  const error = searchParams.get("error");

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
            Community portal
          </p>

          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-forest-950">
            Sign in
          </h1>

          <p className="mt-2 text-sm leading-6 text-stone-600">
            Sign in to access your community services and records.
          </p>

          {status === "password-updated" ? (
            <div
              role="status"
              className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 p-4"
            >
              <p className="text-sm font-semibold text-emerald-900">
                Password updated successfully
              </p>
              <p className="mt-1 text-sm leading-6 text-emerald-800">
                Your password has been changed. You can now sign in using
                your new password.
              </p>
            </div>
          ) : null}

          {error === "recovery" ? (
            <div
              role="alert"
              className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4"
            >
              <p className="text-sm font-semibold text-red-900">
                Password recovery session unavailable
              </p>
              <p className="mt-1 text-sm leading-6 text-red-800">
                Your recovery link may have expired or is invalid. Request
                a new password reset link to continue.
              </p>
              <Link
                href="/forgot-password"
                className="mt-2 inline-block text-sm font-semibold text-red-900 underline"
              >
                Request a new reset link
              </Link>
            </div>
          ) : null}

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
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-forest-950"
                >
                  Password
                </label>

                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-forest-700 hover:text-forest-950"
                >
                  Forgot password?
                </Link>
              </div>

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
              {isPending ? "Signing in..." : "Sign in"}
            </button>
          </form>
        </div>

        <div className="mt-6 text-center">
          <p className="text-sm text-stone-600">
            Don&apos;t have a community account?
          </p>

          <Link
            href="/register"
            className="mt-2 inline-block text-sm font-semibold text-forest-800 hover:text-forest-950"
          >
            Create a community account
          </Link>
        </div>

        <p className="mt-6 text-center text-xs text-stone-500">
          Account access is managed by your traditional authority.
        </p>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-cream-50" aria-busy="true" />
      }
    >
      <LoginForm />
    </Suspense>
  );
}