import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

const modules = [
  {
    name: "Community administration",
    description: "Community member profiles and administration",
  },
  {
    name: "Governance structures",
    description: "Villages, councils and governance units",
  },
  {
    name: "Meetings and attendance",
    description: "Meeting schedules and attendance registers",
  },
  {
    name: "Resolutions and minutes",
    description: "Governance decisions and official records",
  },
  {
    name: "Announcements",
    description: "Community notices and communications",
  },
  {
    name: "Reports and audit history",
    description: "Administrative reporting and activity history",
  },
];

function SignOutButton() {
  return (
    <form action="/logout" method="post">
      <input
        type="hidden"
        name="redirectTo"
        value="/official-access"
      />
      <button
        type="submit"
        className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-100"
      >
        Sign out
      </button>
    </form>
  );
}

function PlatformWorkspace() {
  return (
    <main className="min-h-screen bg-[#f7f6f1]">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between px-5 py-5 sm:px-8">
          <div>
            <p className="text-xl font-bold tracking-tight text-forest-950">
              Makgotla
            </p>
            <p className="mt-1 text-xs uppercase tracking-[0.18em] text-stone-500">
              Platform administration
            </p>
          </div>
          <SignOutButton />
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-5 py-12 sm:px-8">
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-10">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-950 text-lg text-white">
              M
            </span>
            <div>
              <p className="text-sm font-semibold text-forest-950">
                Platform access
              </p>
              <p className="text-xs text-stone-500">
                Appointment verification successful
              </p>
            </div>
          </div>

          <p className="mt-8 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">
            Access verified
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-forest-950">
            Platform workspace
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-stone-600">
            Your platform administrator appointment has been verified.
            Platform operations will only become available when the required
            permissions have been assigned and checked.
          </p>

          <div className="mt-8 rounded-xl border border-stone-200 bg-stone-50 p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Account
            </p>
            <p className="mt-2 text-sm font-medium text-stone-900">
              Platform administrator
            </p>
          </div>

          <p className="mt-6 text-xs leading-6 text-stone-500">
            Platform administration is separate from traditional authority
            governance. Access to sensitive records and personal information
            requires additional permissions.
          </p>
        </div>
      </section>
    </main>
  );
}

export default async function OfficialPortalPage() {
  const access = await verifyOfficialAccess();

  if (access.status === "unauthenticated") {
    redirect("/official-access");
  }

  if (access.status === "verification_error") {
    redirect("/official-access?error=verification");
  }

  if (access.status === "unauthorised") {
    redirect("/official-access?error=unauthorised");
  }

  if (access.status === "authorised_platform") {
    return <PlatformWorkspace />;
  }

  const displayName = access.user.email ?? "Signed-in official";

  const isAuthorityAdmin =
    access.membership.role_code === "authority_admin";

  const roleLabel = isAuthorityAdmin
    ? "Authority administrator"
    : "Governance official";

  const scopeLabel = isAuthorityAdmin
    ? "Whole authority"
    : "Assigned governance unit";

  const supabase = await createClient();

  const { data: authority, error: authorityError } = await supabase
    .schema("makgotla")
    .from("traditional_authorities")
    .select("name, province, district, municipality, authority_type")
    .eq("id", access.membership.authority_id)
    .maybeSingle();

  let governanceUnit: {
    name: string;
    unit_type: string;
    code: string | null;
  } | null = null;

  let unitError: unknown = null;

  if (access.membership.governance_unit_id) {
    const result = await supabase
      .schema("makgotla")
      .from("governance_units")
      .select("name, unit_type, code")
      .eq("id", access.membership.governance_unit_id)
      .eq("authority_id", access.membership.authority_id)
      .maybeSingle();

    governanceUnit = result.data;
    unitError = result.error;
  }

  const workspaceDetailsUnavailable =
    Boolean(authorityError) ||
    !authority ||
    (!isAuthorityAdmin && (Boolean(unitError) || !governanceUnit));

  const authorityLocation = authority
    ? [authority.province, authority.district, authority.municipality]
        .filter(Boolean)
        .join(", ")
    : "";

  return (
    <main className="min-h-screen bg-[#f7f6f1]">
      <div className="flex min-h-screen">
        {/* Desktop sidebar */}
        <aside className="hidden w-[270px] shrink-0 flex-col border-r border-white/10 bg-forest-950 text-white lg:flex">
          <div className="border-b border-white/10 px-7 py-7">
            <p className="text-2xl font-bold tracking-tight">Makgotla</p>
            <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.2em] text-emerald-200/70">
              Governance platform
            </p>
          </div>

          <div className="px-5 py-7">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-200/60">
              Workspace
            </p>

            <nav aria-label="Main navigation" className="mt-4">
              <a
                href="#overview"
                className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-sm font-medium text-white"
                aria-current="page"
              >
                <span className="h-2 w-2 rounded-full bg-gold-400" />
                Overview
              </a>
            </nav>

            <p className="mt-9 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-200/60">
              Governance modules
            </p>

            <div className="mt-4 space-y-1">
              {modules.map((module) => (
                <div
                  key={module.name}
                  className="flex items-center justify-between gap-2 rounded-lg px-3 py-3"
                >
                  <span className="text-sm text-emerald-50/75">
                    {module.name}
                  </span>
                  <span className="shrink-0 rounded-md border border-white/10 px-2 py-1 text-[9px] uppercase tracking-wider text-emerald-100/50">
                    Soon
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-auto border-t border-white/10 p-5">
            <p className="truncate text-xs font-medium text-white">
              {displayName}
            </p>
            <p className="mt-1 text-xs text-emerald-100/60">{roleLabel}</p>
          </div>
        </aside>

        {/* Main workspace */}
        <div className="min-w-0 flex-1">
          <header className="border-b border-stone-200 bg-white">
            <div className="flex items-center justify-between gap-4 px-5 py-5 sm:px-8">
              <div>
                <p className="text-lg font-bold tracking-tight text-forest-950 lg:hidden">
                  Makgotla
                </p>
                <p className="hidden text-xs uppercase tracking-[0.16em] text-stone-500 lg:block">
                  Governance administration
                </p>
                <p className="mt-1 text-xs text-stone-500 lg:hidden">
                  Official workspace
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span className="hidden rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 sm:inline-flex">
                  Official access verified
                </span>
                <SignOutButton />
              </div>
            </div>

            {/* Mobile navigation */}
            <div className="border-t border-stone-100 px-5 py-3 lg:hidden">
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium text-forest-950">
                  Workspace navigation
                  <span className="text-stone-500 transition group-open:rotate-180">
                    ↓
                  </span>
                </summary>

                <nav
                  aria-label="Mobile navigation"
                  className="mt-4 space-y-1 border-t border-stone-100 pt-3"
                >
                  <a
                    href="#overview"
                    className="block rounded-lg bg-emerald-50 px-3 py-2.5 text-sm font-medium text-forest-950"
                  >
                    Overview
                  </a>
                  {modules.map((module) => (
                    <div
                      key={module.name}
                      className="flex items-center justify-between gap-3 px-3 py-2.5"
                    >
                      <span className="text-sm text-stone-600">
                        {module.name}
                      </span>
                      <span className="text-[10px] uppercase tracking-wider text-stone-400">
                        Soon
                      </span>
                    </div>
                  ))}
                </nav>
              </details>
            </div>
          </header>

          <div
            id="overview"
            className="mx-auto max-w-[1400px] px-5 py-8 sm:px-8 sm:py-10"
          >
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">
                  Governance workspace
                </p>
                <h1 className="mt-3 text-3xl font-semibold tracking-tight text-forest-950 sm:text-4xl">
                  Overview
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-7 text-stone-600">
                  Your official account is verified. This workspace will
                  provide access to the governance functions assigned to
                  your appointment.
                </p>
              </div>

              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                <span className="h-2 w-2 rounded-full bg-emerald-600" />
                Account verified
              </div>
            </div>

            {/* Account context */}
            <section
              aria-labelledby="account-heading"
              className="mt-9 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm"
            >
              <div className="border-b border-stone-100 px-6 py-5 sm:px-7">
                <h2
                  id="account-heading"
                  className="font-semibold text-forest-950"
                >
                  Your access
                </h2>
                <p className="mt-1 text-sm text-stone-500">
                  Verified account and governance appointment
                </p>
              </div>

              <dl className="grid gap-6 px-6 py-6 sm:grid-cols-2 sm:px-7 lg:grid-cols-3">
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wider text-stone-500">
                    Signed in as
                  </dt>
                  <dd className="mt-2 break-all text-sm font-semibold text-stone-900">
                    {displayName}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs font-medium uppercase tracking-wider text-stone-500">
                    Appointment
                  </dt>
                  <dd className="mt-2 text-sm font-semibold text-stone-900">
                    {access.membership.role_title || roleLabel}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs font-medium uppercase tracking-wider text-stone-500">
                    Governance scope
                  </dt>
                  <dd className="mt-2 text-sm font-semibold text-stone-900">
                    {scopeLabel}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs font-medium uppercase tracking-wider text-stone-500">
                    Traditional authority
                  </dt>
                  <dd className="mt-2 text-sm font-semibold text-stone-900">
                    {authority?.name ?? "Unavailable"}
                  </dd>
                  {authorityLocation ? (
                    <p className="mt-1 text-xs text-stone-500">
                      {authorityLocation}
                    </p>
                  ) : null}
                </div>

                {!isAuthorityAdmin ? (
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wider text-stone-500">
                      Assigned governance unit
                    </dt>
                    <dd className="mt-2 text-sm font-semibold text-stone-900">
                      {governanceUnit?.name ?? "Unavailable"}
                    </dd>
                    {governanceUnit ? (
                      <p className="mt-1 text-xs text-stone-500">
                        {governanceUnit.unit_type.replaceAll("_", " ")}
                        {governanceUnit.code ? ` · ${governanceUnit.code}` : ""}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </dl>

              {workspaceDetailsUnavailable ? (
                <p className="border-t border-amber-100 bg-amber-50 px-6 py-4 text-sm text-amber-900 sm:px-7">
                  Some governance details could not be retrieved. Please contact
                  your platform administrator if this problem continues.
                </p>
              ) : null}
            </section>

            {/* Modules */}
            <section aria-labelledby="modules-heading" className="mt-10">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                <div>
                  <h2
                    id="modules-heading"
                    className="text-xl font-semibold tracking-tight text-forest-950"
                  >
                    Governance modules
                  </h2>
                  <p className="mt-2 text-sm text-stone-500">
                    The workspace is being prepared for controlled,
                    permission-based access.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {isAuthorityAdmin ? (
                    <>
                      <a href="/official/registrations" className="rounded-lg bg-forest-950 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-forest-800">
                        Review registrations
                      </a>
                      <a href="/official/people" className="rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-xs font-semibold text-forest-950 transition hover:bg-stone-50">
                        Open people register
                      </a>
                      <a href="/official/households" className="rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-xs font-semibold text-forest-950 transition hover:bg-stone-50">
                        Manage households
                      </a>
                      <a href="/official/family" className="rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-xs font-semibold text-forest-950 transition hover:bg-stone-50">
                        Family relationships
                      </a>
                      <a href="/official/guardians" className="rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-xs font-semibold text-forest-950 transition hover:bg-stone-50">
                        Guardians and minors
                      </a>
                      <a href="/official/losika" className="rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-xs font-semibold text-forest-950 transition hover:bg-stone-50">
                        Losika and clans
                      </a>
                      <a href="/official/leadership" className="rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-xs font-semibold text-forest-950 transition hover:bg-stone-50">
                        Traditional leadership
                      </a>
                      <a href="/official/councils" className="rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-xs font-semibold text-forest-950 transition hover:bg-stone-50">
                        Councils and committees
                      </a>
                      <a href="/official/resolutions" className="rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-xs font-semibold text-forest-950 transition hover:bg-stone-50">
                        Resolution implementation
                      </a>
                      <a href="/official/services/proof-of-residence" className="rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-xs font-semibold text-forest-950 transition hover:bg-stone-50">
                        Proof of Residence applications
                      </a>
                      <a href="/official/land" className="rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-xs font-semibold text-forest-950 transition hover:bg-stone-50">
                        Land and PTO register
                      </a>
                    </>
                  ) : null}
                  <p className="text-xs text-stone-400">
                    Modules are not yet enabled
                  </p>
                </div>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {modules.map((module, index) => (
                  <article
                    key={module.name}
                    className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-cream-100 text-sm font-semibold text-forest-800">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="rounded-full bg-stone-100 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-stone-500">
                        In preparation
                      </span>
                    </div>

                    <h3 className="mt-5 text-sm font-semibold text-forest-950">
                      {module.name}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-stone-500">
                      {module.description}
                    </p>
                  </article>
                ))}
              </div>
            </section>

            <footer className="mt-12 border-t border-stone-200 py-6">
              <p className="text-xs leading-6 text-stone-500">
                Makgotla · Traditional Governance Management Platform
              </p>
              <p className="mt-1 text-xs text-stone-400">
                Access to information and actions is subject to assigned
                permissions and governance scope.
              </p>
            </footer>
          </div>
        </div>
      </div>
    </main>
  );
}