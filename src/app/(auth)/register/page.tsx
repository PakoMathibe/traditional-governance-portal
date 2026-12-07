import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { registerCommunityMember } from "./actions";

type RegisterPageProps = {
  searchParams: Promise<{
    status?: string;
    error?: string;
  }>;
};

const errorMessages: Record<string, string> = {
  invalid: "Please check your details and try again.",
  unavailable: "Registration is temporarily unavailable. Please try again later.",
  registration: "We could not complete your registration. Please try again.",
};

export default async function RegisterPage({
  searchParams,
}: RegisterPageProps) {
  const params = await searchParams;

  let authorities: {
    id: string;
    name: string;
    province: string | null;
  }[] = [];

  let authorityLookupFailed = false;

  try {
    const admin = createAdminClient();

    const { data, error } = await admin
      .schema("makgotla")
      .from("traditional_authorities")
      .select("id, name, province")
      .eq("status", "active")
      .order("name");

    if (error) {
      throw error;
    }

    authorities = data ?? [];
  } catch (error) {
    console.error("Authority list could not be loaded.");
    authorityLookupFailed = true;
  }

  const registrationAvailable =
    authorities.length > 0 && !authorityLookupFailed;

  return (
    <main className="min-h-screen bg-cream-50">
      <div className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-5 py-12 sm:px-8">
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
            Create your account
          </h1>

          <p className="mt-2 text-sm leading-6 text-stone-600">
            Register to access community services. Your application will be
            reviewed by the relevant traditional authority.
          </p>

          {params.status === "check-email" ? (
            <div
              role="status"
              className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-emerald-900"
            >
              If your registration was accepted, a verification email has
              been sent to the address provided. Please check your inbox
              and follow the instructions.
            </div>
          ) : null}

          {params.error && errorMessages[params.error] ? (
            <div
              role="alert"
              className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
            >
              {errorMessages[params.error]}
            </div>
          ) : null}

          {!registrationAvailable ? (
            <div className="mt-8 rounded-lg border border-amber-200 bg-amber-50 p-4">
              <h2 className="font-semibold text-amber-950">
                Registration is not yet available
              </h2>
              <p className="mt-2 text-sm leading-6 text-amber-900">
                {authorityLookupFailed
                  ? "We are unable to load the authority list at the moment."
                  : "No traditional authorities are currently accepting registrations on Makgotla. Please check again later."}
              </p>
            </div>
          ) : (
            <form
              action={registerCommunityMember}
              className="mt-8 space-y-5"
            >
              <div>
                <label htmlFor="legalFirstName" className="block text-sm font-medium text-forest-950">Legal first name *</label>
                <input id="legalFirstName" name="legalFirstName" required maxLength={100} autoComplete="given-name"
                  className="mt-2 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-forest-950 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/20" />
              </div>
              <div>
                <label htmlFor="legalMiddleNames" className="block text-sm font-medium text-forest-950">Middle names</label>
                <input id="legalMiddleNames" name="legalMiddleNames" maxLength={200} autoComplete="additional-name"
                  className="mt-2 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-forest-950 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/20" />
              </div>
              <div>
                <label htmlFor="legalSurname" className="block text-sm font-medium text-forest-950">Legal surname *</label>
                <input id="legalSurname" name="legalSurname" required maxLength={100} autoComplete="family-name"
                  className="mt-2 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-forest-950 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/20" />
              </div>
              <div>
                <label htmlFor="preferredName" className="block text-sm font-medium text-forest-950">Preferred name</label>
                <input id="preferredName" name="preferredName" maxLength={100}
                  className="mt-2 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-forest-950 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/20" />
              </div>
              <div>
                <label htmlFor="dateOfBirth" className="block text-sm font-medium text-forest-950">Date of birth</label>
                <input id="dateOfBirth" name="dateOfBirth" type="date" required
                  className="mt-2 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-forest-950 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/20" />
                <p className="mt-1.5 text-xs text-stone-500">Self-service registration is for adults aged 18 or older. Guardian-assisted registration will be provided separately.</p>
              </div>

              <div>
                <label
                  htmlFor="username"
                  className="block text-sm font-medium text-forest-950"
                >
                  Username
                </label>
                <input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  minLength={3}
                  maxLength={30}
                  pattern="[a-zA-Z0-9][a-zA-Z0-9._-]{2,29}"
                  required
                  placeholder="Choose a username"
                  className="mt-2 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-forest-950 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/20"
                />
                <p className="mt-1.5 text-xs text-stone-500">
                  Use 3–30 letters, numbers, dots, underscores or hyphens.
                </p>
              </div>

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
                  placeholder="you@example.com"
                  className="mt-2 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-forest-950 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/20"
                />
                <p className="mt-1.5 text-xs text-stone-500">
                  You will need access to this email address to verify your account.
                </p>
              </div>

              <div>
                <label
                  htmlFor="phone"
                  className="block text-sm font-medium text-forest-950"
                >
                  Mobile number
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  maxLength={25}
                  required
                  placeholder="e.g. 082 123 4567"
                  className="mt-2 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-forest-950 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/20"
                />
              </div>

              <div>
                <label
                  htmlFor="authorityId"
                  className="block text-sm font-medium text-forest-950"
                >
                  Traditional authority
                </label>
                <select
                  id="authorityId"
                  name="authorityId"
                  required
                  defaultValue=""
                  className="mt-2 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-forest-950 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/20"
                >
                  <option value="" disabled>
                    Select your traditional authority
                  </option>
                  {authorities.map((authority) => (
                    <option key={authority.id} value={authority.id}>
                      {authority.name}
                      {authority.province
                        ? ` — ${authority.province}`
                        : ""}
                    </option>
                  ))}
                </select>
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
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={128}
                  required
                  className="mt-2 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-forest-950 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/20"
                />
                <p className="mt-1.5 text-xs text-stone-500">
                  Use at least 12 characters.
                </p>
              </div>

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="block text-sm font-medium text-forest-950"
                >
                  Confirm password
                </label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={128}
                  required
                  className="mt-2 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-forest-950 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/20"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-lg bg-forest-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-forest-800 focus-visible:outline-gold-500"
              >
                Create account
              </button>

              <p className="text-xs leading-5 text-stone-500">
                Creating an account does not automatically make you an
                approved community member. Membership is subject to
                verification and approval.
              </p>
            </form>
          )}
        </div>

        <p className="mt-6 text-center text-sm text-stone-600">
          Already registered?{" "}
          <Link
            href="/login"
            className="font-semibold text-forest-800 hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}