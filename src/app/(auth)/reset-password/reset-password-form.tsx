"use client";

import { useActionState } from "react";
import Link from "next/link";
import { resetPassword, type ResetPasswordState } from "./actions";

const initialState: ResetPasswordState = {
  error: null,
};

export default function ResetPasswordForm() {
  const [state, formAction, isPending] = useActionState(
    resetPassword,
    initialState
  );

  return (
    <>
      <form action={formAction} className="space-y-5">
        <div>
          <label
            htmlFor="password"
            className="block text-sm font-medium text-forest-950"
          >
            New password
          </label>

          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={12}
            maxLength={128}
            required
            placeholder="At least 12 characters"
            className="mt-2 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-forest-950 outline-none transition focus:border-forest-700 focus:ring-2 focus:ring-forest-700/20"
          />
        </div>

        <div>
          <label
            htmlFor="confirmPassword"
            className="block text-sm font-medium text-forest-950"
          >
            Confirm new password
          </label>

          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            minLength={12}
            maxLength={128}
            required
            placeholder="Enter your new password again"
            className="mt-2 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-forest-950 outline-none transition focus:border-forest-700 focus:ring-2 focus:ring-forest-700/20"
          />
        </div>

        <p className="text-xs leading-5 text-stone-500">
          Use at least 12 characters. A unique password is recommended.
        </p>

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
          {isPending ? "Updating password..." : "Update password"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-stone-600">
        Having trouble?{" "}
        <Link
          href="/forgot-password"
          className="font-semibold text-forest-800 hover:text-forest-950"
        >
          Request another reset link
        </Link>
      </p>
    </>
  );
}