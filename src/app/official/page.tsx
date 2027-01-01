import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { ThemeControl } from "@/components/theme-control";

type WorkspaceModule = {
  name: string;
  description: string;
  href: string;
  group: string;
};

const modules: WorkspaceModule[] = [
  { group: "Governance administration", name: "Official access", description: "Manage existing authority official accounts, roles, unit assignments and access terms.", href: "/official/access" },
  { group: "Governance administration", name: "Notification centre", description: "Review meeting, resolution and case-assignment updates in one inbox.", href: "/official/notifications" },
  { group: "Governance administration", name: "My escalation inbox", description: "Review assigned escalation cases and case activity.", href: "/official/meetings/pack/distribution/escalation/inbox" },
  { group: "Governance oversight", name: "Performance dashboard", description: "Review meetings, quorum, resolutions, document compliance and recorded governance activity.", href: "/official/oversight" },
  { group: "Community records", name: "Application intake", description: "See registration, proof-of-residence and land/PTO submissions in one authority-scoped queue.", href: "/official/intake" },
  { group: "Community records", name: "Registration requests", description: "Review and process community registration applications.", href: "/official/registrations" },
  { group: "Community records", name: "People register", description: "Maintain individual person records for this authority.", href: "/official/people" },
  { group: "Community records", name: "Households", description: "Manage household records and household membership.", href: "/official/households" },
  { group: "Community records", name: "Family relationships", description: "Record and review family relationships.", href: "/official/family" },
  { group: "Community records", name: "Guardians and minors", description: "Manage minor records and guardian representation.", href: "/official/guardians" },
  { group: "Community records", name: "Losika and clans", description: "Maintain Losika groups and affiliation records.", href: "/official/losika" },
  { group: "Governance structures", name: "Governance structure", description: "Configure authority-specific unit types and the parent/child governance hierarchy.", href: "/official/structure" },
  { group: "Governance structures", name: "Traditional leadership", description: "Manage offices, appointments, vacancies and appointment history.", href: "/official/leadership" },
  { group: "Governance structures", name: "Councils and committees", description: "Manage governance bodies, memberships, meetings and resolutions.", href: "/official/councils" },
  { group: "Governance structures", name: "Resolutions", description: "Track approved resolutions and implementation actions.", href: "/official/resolutions" },
  { group: "Land and community services", name: "Land and PTO register", description: "Manage land parcels, applications, allocations, occupancy and succession cases.", href: "/official/land" },
  { group: "Land and community services", name: "Proof of residence", description: "Review community proof-of-residence service applications.", href: "/official/services/proof-of-residence" },
  { group: "Succession oversight", name: "Appeal cases", description: "Review and administer succession decision appeals.", href: "/official/land/appeals" },
  { group: "Succession oversight", name: "Appeal lifecycle", description: "Review appeal timelines, deadlines and case progress.", href: "/official/land/appeal-timeline" },
  { group: "Succession oversight", name: "Hearing management", description: "Manage appeal hearings and hearing records.", href: "/official/land/appeal-hearings" },
  { group: "Succession oversight", name: "Family objections", description: "Review family participation and objection records.", href: "/official/land/family-objections" },
  { group: "Succession oversight", name: "Successor readiness", description: "Review successor participation and hearing readiness.", href: "/official/land/successor-readiness" },
];

const moduleGroups = [...new Set(modules.map((module) => module.group))];

function SignOutButton() {
  return (
    <form action="/logout" method="post">
      <input type="hidden" name="redirectTo" value="/official-access" />
      <button type="submit" className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-100">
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
            <p className="text-xl font-bold tracking-tight text-forest-950">Makgotla</p>
            <p className="mt-1 text-xs uppercase tracking-[0.18em] text-stone-500">Platform administration</p>
          </div>
          <div className="flex items-center gap-3"><ThemeControl /><SignOutButton /></div>
        </div>
      </header>
      <section className="mx-auto max-w-5xl px-5 py-12 sm:px-8">
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-10">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-950 text-lg text-white">M</span>
            <div>
              <p className="text-sm font-semibold text-forest-950">Platform access</p>
              <p className="text-xs text-stone-500">Appointment verification successful</p>
            </div>
          </div>
          <p className="mt-8 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">Access verified</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-forest-950">Platform workspace</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-stone-600">
            Your platform administrator appointment has been verified. Platform operations will only become available when the required permissions have been assigned and checked.
          </p>
          <div className="mt-8 rounded-xl border border-stone-200 bg-stone-50 p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">Account</p>
            <p className="mt-2 text-sm font-medium text-stone-900">Platform administrator</p>
          </div>
          <div className="mt-5 rounded-xl border border-stone-200 bg-white p-5">
            <p className="text-sm font-semibold text-forest-950">Notification worker operations</p>
            <p className="mt-1 text-sm leading-6 text-stone-600">Monitor worker runs, review aggregate metrics and manage the protected dry-run controls.</p>
            <Link href="/official/platform/notification-operations" className="mt-4 inline-flex rounded-lg bg-forest-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest-800">Open operations dashboard →</Link>
          </div>
          <p className="mt-6 text-xs leading-6 text-stone-500">
            Platform administration is separate from traditional authority governance. Access to sensitive records and personal information requires additional permissions.
          </p>
        </div>
      </section>
    </main>
  );
}

function ModuleCard({ module }: { module: WorkspaceModule }) {
  return (
    <Link href={module.href} className="group flex h-full flex-col rounded-xl border border-stone-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2">
      <div className="flex items-start justify-between gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-cream-100 text-sm font-semibold text-forest-800" aria-hidden="true">↗</span>
        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-800">Open module</span>
      </div>
      <h3 className="mt-5 text-sm font-semibold text-forest-950 group-hover:text-emerald-800">{module.name}</h3>
      <p className="mt-2 flex-1 text-sm leading-6 text-stone-500">{module.description}</p>
      <span className="mt-4 text-xs font-semibold text-forest-800">Open workspace <span aria-hidden="true">→</span></span>
    </Link>
  );
}

export default async function OfficialPortalPage() {
  const access = await verifyOfficialAccess();

  if (access.status === "unauthenticated") redirect("/official-access");
  if (access.status === "verification_error") redirect("/official-access?error=verification");
  if (access.status === "unauthorised") redirect("/official-access?error=unauthorised");
  if (access.status === "authorised_platform") return <PlatformWorkspace />;

  const displayName = access.user.email ?? "Signed-in official";
  const isAuthorityAdmin = access.membership.role_code === "authority_admin";
  const roleLabel = isAuthorityAdmin ? "Authority administrator" : "Governance official";
  const scopeLabel = isAuthorityAdmin ? "Whole authority" : "Assigned governance unit";

  const supabase = await createClient();
  const { data: unreadData, error: unreadError } = await supabase.schema("makgotla").rpc("my_official_notification_unread_count");
  const unreadCount = unreadError ? null : Number(unreadData ?? 0);
  const { data: authority, error: authorityError } = await supabase
    .schema("makgotla")
    .from("traditional_authorities")
    .select("name, province, district, municipality")
    .eq("id", access.membership.authority_id)
    .maybeSingle();

  let governanceUnit: { name: string; unit_type: string; code: string | null } | null = null;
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
    Boolean(authorityError) || !authority ||
    (!isAuthorityAdmin && (Boolean(unitError) || !governanceUnit));
  const authorityLocation = authority
    ? [authority.province, authority.district, authority.municipality].filter(Boolean).join(", ")
    : "";

  return (
    <main className="min-h-screen bg-[#f7f6f1]">
      <div className="flex min-h-screen">
        <aside className="hidden w-[270px] shrink-0 flex-col border-r border-white/10 bg-forest-950 text-white lg:flex">
          <div className="border-b border-white/10 px-7 py-7">
            <p className="text-2xl font-bold tracking-tight">Makgotla</p>
            <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.2em] text-emerald-200/70">Governance platform</p>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-7">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-200/60">Workspace</p>
            <nav aria-label="Main navigation" className="mt-4">
              <a href="#overview" aria-current="page" className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 text-sm font-medium text-white">
                <span className="h-2 w-2 rounded-full bg-gold-400" />Overview
              </a>
            </nav>
            <Link href="/official/notifications" className="mt-2 flex items-center justify-between rounded-lg px-3 py-2.5 text-sm text-emerald-50/75 transition hover:bg-white/10 hover:text-white"><span>Notification centre</span>{unreadCount !== null && unreadCount > 0 ? <span className="rounded-full bg-gold-400 px-2 py-0.5 text-[10px] font-bold text-forest-950">{unreadCount > 99 ? "99+" : unreadCount}</span> : null}</Link>
            <Link href="/official/notifications/preferences" className="block rounded-lg px-3 py-2.5 text-sm text-emerald-50/75 transition hover:bg-white/10 hover:text-white">Notification preferences</Link>
            {!isAuthorityAdmin ? <Link href="/official/my-work" className="mt-2 block rounded-lg px-3 py-2.5 text-sm text-emerald-50/75 transition hover:bg-white/10 hover:text-white">My assigned work</Link> : null}
            {isAuthorityAdmin ? (
              <>
                {moduleGroups.map((group) => (
                  <section key={group} className="mt-8">
                    <h2 className="px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-200/60">{group}</h2>
                    <nav aria-label={group} className="mt-3 space-y-1">
                      {modules.filter((module) => module.group === group).map((module) => (
                        <Link key={module.href} href={module.href} className="block rounded-lg px-3 py-2.5 text-sm text-emerald-50/75 transition hover:bg-white/10 hover:text-white">{module.name}</Link>
                      ))}
                    </nav>
                  </section>
                ))}
              </>
            ) : null}
          </div>
          <div className="border-t border-white/10 p-5">
            <p className="truncate text-xs font-medium text-white">{displayName}</p>
            <p className="mt-1 text-xs text-emerald-100/60">{roleLabel}</p>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="border-b border-stone-200 bg-white">
            <div className="flex items-center justify-between gap-4 px-5 py-5 sm:px-8">
              <div>
                <p className="text-lg font-bold tracking-tight text-forest-950 lg:hidden">Makgotla</p>
                <p className="hidden text-xs uppercase tracking-[0.16em] text-stone-500 lg:block">Governance administration</p>
                <p className="mt-1 text-xs text-stone-500 lg:hidden">Official workspace</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="hidden rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 sm:inline-flex">Official access verified</span>
                <Link href="/official/notifications" className="relative rounded-lg border border-stone-200 px-3 py-2 text-sm font-semibold text-forest-900 hover:bg-stone-50" aria-label={unreadCount !== null && unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}>Notifications{unreadCount !== null && unreadCount > 0 ? <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-900">{unreadCount > 99 ? "99+" : unreadCount}</span> : null}</Link>
                <ThemeControl />
                <SignOutButton />
              </div>
            </div>
            <div className="border-t border-stone-100 px-5 py-3 lg:hidden">
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium text-forest-950">
                  Workspace navigation <span className="text-stone-500 transition group-open:rotate-180" aria-hidden="true">↓</span>
                </summary>
                <nav aria-label="Mobile navigation" className="mt-4 space-y-1 border-t border-stone-100 pt-3">
                  <a href="#overview" className="block rounded-lg bg-emerald-50 px-3 py-2.5 text-sm font-medium text-forest-950">Overview</a>
                  <Link href="/official/notifications" className="block rounded-lg px-3 py-2.5 text-sm text-stone-600 hover:bg-stone-50 hover:text-forest-950">Notification centre{unreadCount !== null && unreadCount > 0 ? ` (${unreadCount > 99 ? "99+" : unreadCount} unread)` : ""}</Link>
                  <Link href="/official/notifications/preferences" className="block rounded-lg px-3 py-2.5 text-sm text-stone-600 hover:bg-stone-50 hover:text-forest-950">Notification preferences</Link>
                  {!isAuthorityAdmin ? <Link href="/official/my-work" className="block rounded-lg px-3 py-2.5 text-sm text-stone-600 hover:bg-stone-50 hover:text-forest-950">My assigned work</Link> : null}
                  {isAuthorityAdmin ? modules.map((module) => (
                    <Link key={module.href} href={module.href} className="block rounded-lg px-3 py-2.5 text-sm text-stone-600 hover:bg-stone-50 hover:text-forest-950">{module.group}: {module.name}</Link>
                  )) : null}
                </nav>
              </details>
            </div>
          </header>

          <div id="overview" className="mx-auto max-w-[1400px] px-5 py-8 sm:px-8 sm:py-10">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">Governance workspace</p>
                <h1 className="mt-3 text-3xl font-semibold tracking-tight text-forest-950 sm:text-4xl">Overview</h1>
                <p className="mt-3 max-w-2xl text-sm leading-7 text-stone-600">
                  Your official account is verified. The workspace below reflects the currently available administration routes for your appointment.
                </p>
              </div>
              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                <span className="h-2 w-2 rounded-full bg-emerald-600" />Account verified
              </div>
            </div>

            <section aria-labelledby="account-heading" className="mt-9 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
              <div className="border-b border-stone-100 px-6 py-5 sm:px-7">
                <h2 id="account-heading" className="font-semibold text-forest-950">Your access</h2>
                <p className="mt-1 text-sm text-stone-500">Verified account and governance appointment</p>
              </div>
              <dl className="grid gap-6 px-6 py-6 sm:grid-cols-2 sm:px-7 lg:grid-cols-3">
                <div><dt className="text-xs font-medium uppercase tracking-wider text-stone-500">Signed in as</dt><dd className="mt-2 break-all text-sm font-semibold text-stone-900">{displayName}</dd></div>
                <div><dt className="text-xs font-medium uppercase tracking-wider text-stone-500">Appointment</dt><dd className="mt-2 text-sm font-semibold text-stone-900">{access.membership.role_title || roleLabel}</dd></div>
                <div><dt className="text-xs font-medium uppercase tracking-wider text-stone-500">Governance scope</dt><dd className="mt-2 text-sm font-semibold text-stone-900">{scopeLabel}</dd></div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wider text-stone-500">Traditional authority</dt>
                  <dd className="mt-2 text-sm font-semibold text-stone-900">{authority?.name ?? "Unavailable"}</dd>
                  {authorityLocation ? <p className="mt-1 text-xs text-stone-500">{authorityLocation}</p> : null}
                </div>
                {!isAuthorityAdmin ? (
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wider text-stone-500">Assigned governance unit</dt>
                    <dd className="mt-2 text-sm font-semibold text-stone-900">{governanceUnit?.name ?? "Unavailable"}</dd>
                    {governanceUnit ? <p className="mt-1 text-xs text-stone-500">{governanceUnit.unit_type.replaceAll("_", " ")}{governanceUnit.code ? ` · ${governanceUnit.code}` : ""}</p> : null}
                  </div>
                ) : null}
              </dl>
              {workspaceDetailsUnavailable ? (
                <p className="border-t border-amber-100 bg-amber-50 px-6 py-4 text-sm text-amber-900 sm:px-7">
                  Some governance details could not be retrieved. Please contact your platform administrator if this problem continues.
                </p>
              ) : null}
            </section>

            <section aria-labelledby="modules-heading" className="mt-10">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                <div>
                  <h2 id="modules-heading" className="text-xl font-semibold tracking-tight text-forest-950">
                    {isAuthorityAdmin ? "Available administration modules" : "Your assigned workspace"}
                  </h2>
                  <p className="mt-2 text-sm text-stone-500">
                    {isAuthorityAdmin
                      ? "These links open existing authority-administration pages. Each page performs its own access and authority-scope checks."
                      : "Your appointment is verified, but the current release does not yet expose a module catalogue for scoped governance-official permissions."}
                  </p>
                </div>
                {isAuthorityAdmin ? <span className="text-xs font-medium text-emerald-800">{modules.length} available routes</span> : null}
              </div>

              {isAuthorityAdmin ? (
                <div className="mt-7 space-y-9">
                  {moduleGroups.map((group) => (
                    <section key={group} aria-labelledby={`group-${moduleGroups.indexOf(group)}`}>
                      <h3 id={`group-${moduleGroups.indexOf(group)}`} className="mb-4 text-sm font-semibold text-forest-900">{group}</h3>
                      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {modules.filter((module) => module.group === group).map((module) => <ModuleCard key={module.href} module={module} />)}
                      </div>
                    </section>
                  ))}
                </div>
              ) : (
                <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-5">
                  <p className="text-sm font-semibold text-amber-950">Scoped module access is not yet configured</p>
                  <p className="mt-2 text-sm leading-6 text-amber-900">
                    Your current personal work queue is available below. Broader unit-scoped administration modules still require authority-managed role and permission configuration.
                  </p>
                  <Link href="/official/my-work" className="mt-4 inline-flex rounded-lg bg-forest-950 px-4 py-2.5 text-sm font-semibold text-white">Open my assigned work</Link>
                </div>
              )}
            </section>

            <footer className="mt-12 border-t border-stone-200 py-6">
              <p className="text-xs leading-6 text-stone-500">Makgotla · Traditional Governance Management Platform</p>
              <p className="mt-1 text-xs text-stone-400">Access to information and actions is subject to assigned permissions and governance scope.</p>
            </footer>
          </div>
        </div>
      </div>
    </main>
  );
}
