import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updateCommunityProfile } from "./actions";
import { ThemeControl } from "@/components/theme-control";

type Profile = { full_name: string; phone: string | null; preferred_language: string };
type LinkRow = { authority_id: string; person_id: string; verification_status: string; link_type: string };
type Person = { id: string; authority_id: string; legal_first_name: string; legal_surname: string; person_status: string };
type Membership = { authority_id: string; person_id: string; membership_status: string };
type HouseholdMembership = { id: string; authority_id: string; household_id: string; person_id: string; relationship_to_household: string | null; is_household_representative: boolean };
type Household = { id: string; authority_id: string; household_code: string | null; household_name: string | null; village_or_area: string | null; household_status: string };
type Authority = { id: string; name: string };
type Application = { id: string; authority_id: string; application_number: string; status: string; submitted_at: string; kind: string; description: string };

const nav = [
  { href: "/community", label: "Home", icon: "⌂" },
  { href: "/community/calendar", label: "Calendar", icon: "▦" },
  { href: "/community/services", label: "Services", icon: "▦" },
  { href: "/community/applications", label: "Applications", icon: "▤" },
  { href: "/community/family", label: "Family", icon: "♧" },
  { href: "/community/notifications", label: "Inbox", icon: "♢" },
  { href: "/community/documents", label: "Documents", icon: "▧" },
  { href: "/community/workforce", label: "My employment", icon: "◷" },
  { href: "/community/library", label: "Governance library", icon: "▤" },
];

function dateLabel(value: string) {
  return new Date(value).toLocaleDateString("en-ZA", { timeZone: "Africa/Johannesburg", day: "numeric", month: "short", year: "numeric" });
}

function statusLabel(value: string) {
  return value.replaceAll("_", " ");
}

export default async function CommunityPortalPage({
  searchParams,
}: {
  searchParams: Promise<{ profile?: string }>;
}) {
  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) redirect("/login");

  const [{ data: profileData, error: profileError }, { data: linkData, error: linkError }] = await Promise.all([
    supabase.schema("makgotla").from("user_profiles").select("full_name,phone,preferred_language").eq("user_id", user.id).maybeSingle(),
    supabase.schema("makgotla").from("person_account_links").select("authority_id,person_id,verification_status,link_type").eq("user_id", user.id).eq("link_type", "self").limit(20),
  ]);

  const profile = profileData as Profile | null;
  const accountLinks = (linkData ?? []) as LinkRow[];
  const verifiedLinks = accountLinks.filter((item) => item.verification_status === "verified");
  const personIds = [...new Set(verifiedLinks.map((item) => item.person_id))];
  const authorityIds = [...new Set(verifiedLinks.map((item) => item.authority_id))];
  const verifiedLinkPairs = new Set(verifiedLinks.map((item) => `${item.authority_id}:${item.person_id}`));
  const belongsToVerifiedAccount = (item: { authority_id: string; person_id: string }) =>
    verifiedLinkPairs.has(`${item.authority_id}:${item.person_id}`);

  let people: Person[] = [];
  let memberships: Membership[] = [];
  let householdMemberships: HouseholdMembership[] = [];
  let households: Household[] = [];
  let authorities: Authority[] = [];
  let applications: Application[] = [];
  let loadError = Boolean(profileError || linkError);

  if (personIds.length) {
    const [peopleResult, membershipResult, householdResult, proofResult, landResult] = await Promise.all([
      supabase.schema("makgotla").from("people").select("id,authority_id,legal_first_name,legal_surname,person_status").in("id", personIds),
      supabase.schema("makgotla").from("community_memberships").select("authority_id,person_id,membership_status").in("person_id", personIds),
      supabase.schema("makgotla").from("household_memberships").select("id,authority_id,household_id,person_id,relationship_to_household,is_household_representative").in("person_id", personIds).eq("membership_status", "active"),
      supabase.schema("makgotla").from("proof_of_residence_applications").select("id,authority_id,applicant_person_id,application_number,status,submitted_at,purpose").in("applicant_person_id", personIds).order("submitted_at", { ascending: false }).limit(10),
      supabase.schema("makgotla").from("land_applications").select("id,authority_id,applicant_person_id,application_number,status,submitted_at,application_type").in("applicant_person_id", personIds).order("submitted_at", { ascending: false }).limit(10),
    ]);
    people = ((peopleResult.data ?? []) as Person[]).filter((person) => verifiedLinkPairs.has(`${person.authority_id}:${person.id}`));
    memberships = ((membershipResult.data ?? []) as Membership[]).filter(belongsToVerifiedAccount);
    householdMemberships = ((householdResult.data ?? []) as HouseholdMembership[]).filter(belongsToVerifiedAccount);
    loadError = loadError || Boolean(peopleResult.error || membershipResult.error || householdResult.error || proofResult.error || landResult.error);
    applications = [
      ...((proofResult.data ?? []) as Array<{ id: string; authority_id: string; applicant_person_id: string; application_number: string; status: string; submitted_at: string; purpose: string }>).filter((item) => belongsToVerifiedAccount({ authority_id: item.authority_id, person_id: item.applicant_person_id })).map((item) => ({ ...item, kind: "Proof of residence", description: item.purpose })),
      ...((landResult.data ?? []) as Array<{ id: string; authority_id: string; applicant_person_id: string; application_number: string; status: string; submitted_at: string; application_type: string }>).filter((item) => belongsToVerifiedAccount({ authority_id: item.authority_id, person_id: item.applicant_person_id })).map((item) => ({ ...item, kind: "Land / PTO", description: item.application_type })),
    ].sort((a, b) => b.submitted_at.localeCompare(a.submitted_at)).slice(0, 8);
  }

  const householdIds = [...new Set(householdMemberships.map((item) => item.household_id))];
  if (householdIds.length) {
    const { data, error } = await supabase.schema("makgotla").from("households").select("id,authority_id,household_code,household_name,village_or_area,household_status").in("id", householdIds);
    households = (data ?? []) as Household[];
    loadError = loadError || Boolean(error);
  }

  if (authorityIds.length) {
    const { data, error } = await supabase.schema("makgotla").from("traditional_authorities").select("id,name").in("id", authorityIds);
    authorities = (data ?? []) as Authority[];
    loadError = loadError || Boolean(error);
  }

  const params = await searchParams;
  const firstName = profile?.full_name?.trim().split(/\s+/)[0] || "there";
  const pendingVerification = accountLinks.some((item) => item.verification_status !== "verified");
  const activeMembershipCount = memberships.filter((item) => item.membership_status === "active").length;
  const authorityName = (id: string) => authorities.find((item) => item.id === id)?.name ?? "Traditional authority";
  const personName = (id: string) => {
    const person = people.find((item) => item.id === id);
    return person ? `${person.legal_first_name} ${person.legal_surname}` : "Person record";
  };

  return (
    <div className="min-h-screen bg-[#f7f6f1] text-stone-800">
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <Link href="/community" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-950 text-lg font-semibold text-gold-400">M</span>
            <span><span className="block text-base font-bold text-forest-950">Makgotla</span><span className="block text-[10px] uppercase tracking-[0.16em] text-stone-500">Community portal</span></span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-stone-500 sm:inline">{profile?.full_name ?? user.email}</span>
            <ThemeControl />
            <form action="/logout" method="post"><button className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50">Sign out</button></form>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="hidden min-h-[calc(100vh-65px)] border-r border-stone-200 bg-white p-5 lg:block">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">My Makgotla</p>
          <nav className="space-y-1">{nav.map((item) => <Link key={item.href} href={item.href} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-stone-700 transition hover:bg-cream-100 hover:text-forest-950"><span className="w-5 text-center text-lg">{item.icon}</span>{item.label}</Link>)}</nav>
          <div className="mt-8 rounded-xl bg-cream-100 p-4"><p className="text-xs font-semibold text-forest-950">Need assistance?</p><p className="mt-1 text-xs leading-5 text-stone-600">Contact your traditional authority for help with your membership or applications.</p></div>
        </aside>

        <main className="min-w-0 px-4 py-6 pb-28 sm:px-6 sm:py-8 lg:px-8 lg:pb-10">
          <section className="rounded-2xl bg-forest-950 px-5 py-7 text-white sm:px-8 sm:py-9">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-400">Your community account</p>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">Dumela, {firstName}.</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-white/65">Access your community records, apply for services and follow the progress of your requests.</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link href="/community/services" className="rounded-lg bg-gold-400 px-4 py-2.5 text-sm font-semibold text-forest-950 hover:bg-gold-300">Browse community services</Link>
              <Link href="/community/applications" className="rounded-lg border border-white/25 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10">My applications</Link>
              <Link href="/community/services/land" className="rounded-lg border border-white/25 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10">Land / PTO services</Link>
            </div>
          </section>

          {params.profile === "updated" ? <p role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Your account details have been updated.</p> : null}
          {params.profile === "error" ? <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">Your account details could not be updated. Please check the information and try again.</p> : null}
          {loadError ? <p role="status" className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Some account information could not be loaded. Refresh the page or contact your authority if the problem continues.</p> : null}

          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <article className="rounded-xl border border-stone-200 bg-white p-5"><p className="text-xs text-stone-500">Verified person records</p><p className="mt-2 text-2xl font-semibold text-forest-950">{people.length}</p></article>
            <article className="rounded-xl border border-stone-200 bg-white p-5"><p className="text-xs text-stone-500">Active memberships</p><p className="mt-2 text-2xl font-semibold text-forest-950">{activeMembershipCount}</p></article>
            <article className="rounded-xl border border-stone-200 bg-white p-5"><p className="text-xs text-stone-500">Households linked</p><p className="mt-2 text-2xl font-semibold text-forest-950">{households.length}</p></article>
            <article className="rounded-xl border border-stone-200 bg-white p-5"><p className="text-xs text-stone-500">Recent applications</p><p className="mt-2 text-2xl font-semibold text-forest-950">{applications.length}</p></article>
          </div>

          {people.length === 0 ? (
            <section className="mt-6 rounded-2xl border border-amber-200 bg-white p-5 sm:p-6">
              <h2 className="font-semibold text-forest-950">Your community identity is awaiting verification</h2>
              <p className="mt-2 text-sm leading-6 text-stone-600">{pendingVerification ? "Your account link has been received and is awaiting verification by the authority." : "Your login is active, but it is not yet linked to a verified community person record. Your authority must verify your identity before you can submit member applications."}</p>
              <p className="mt-3 text-xs text-stone-500">You can still review your account details below.</p>
            </section>
          ) : (
            <div className="mt-6 grid gap-5 xl:grid-cols-2">
              <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
                <h2 className="text-base font-semibold text-forest-950">My community identity</h2>
                <div className="mt-4 divide-y divide-stone-100">{people.map((person) => <div key={person.id} className="py-3 first:pt-0"><p className="font-medium text-stone-800">{personName(person.id)}</p><p className="mt-1 text-xs text-stone-500">{authorityName(person.authority_id)} · {person.person_status.replaceAll("_", " ")}</p></div>)}</div>
              </section>
              <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
                <h2 className="text-base font-semibold text-forest-950">My household</h2>
                {households.length ? <div className="mt-4 space-y-3">{households.map((household) => <article key={household.id} className="rounded-xl bg-cream-50 p-4"><p className="font-medium text-stone-800">{household.household_name || household.household_code || "Household record"}</p><p className="mt-1 text-sm text-stone-500">{household.village_or_area || "Area not recorded"} · {household.household_status.replaceAll("_", " ")}</p><p className="mt-2 text-xs text-stone-500">{householdMemberships.filter((item) => item.household_id === household.id).map((item) => item.relationship_to_household || (item.is_household_representative ? "Representative" : "Member")).join(" · ")}</p></article>)}</div> : <p className="mt-3 text-sm text-stone-500">No household membership is currently linked to your verified person record.</p>}
              </section>
            </div>
          )}

          <section className="mt-6 rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3"><div><h2 className="font-semibold text-forest-950">My recent applications</h2><p className="mt-1 text-xs text-stone-500">Applications submitted through the available online services.</p></div><Link href="/community/applications" className="text-xs font-semibold text-forest-800 underline underline-offset-4">View all applications</Link></div>
            {applications.length ? <div className="mt-4 divide-y divide-stone-100">{applications.map((application) => <article key={application.id} className="flex flex-col justify-between gap-2 py-4 first:pt-0 sm:flex-row sm:items-center"><div><p className="text-sm font-semibold text-stone-800">{application.kind} · {application.application_number}</p><p className="mt-1 text-xs text-stone-500">{authorityName(application.authority_id)} · {dateLabel(application.submitted_at)}</p></div><span className="w-fit rounded-full bg-cream-100 px-3 py-1 text-xs font-semibold capitalize text-stone-700">{statusLabel(application.status)}</span></article>)}</div> : <p className="mt-4 rounded-xl bg-cream-50 p-4 text-sm text-stone-500">No online applications are linked to your account yet.</p>}
          </section>

          <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Link href="/community/services/proof-of-residence" className="rounded-2xl border border-stone-200 bg-white p-5 transition hover:border-gold-500"><p className="text-xs font-semibold uppercase tracking-wider text-gold-700">Community service</p><h2 className="mt-2 font-semibold text-forest-950">Proof of residence</h2><p className="mt-2 text-sm leading-6 text-stone-500">Apply for a residence certificate and track its progress.</p></Link>
            <Link href="/community/services/land" className="rounded-2xl border border-stone-200 bg-white p-5 transition hover:border-gold-500"><p className="text-xs font-semibold uppercase tracking-wider text-gold-700">Land administration</p><h2 className="mt-2 font-semibold text-forest-950">Land and PTO</h2><p className="mt-2 text-sm leading-6 text-stone-500">Submit land applications, provide evidence and respond to information requests.</p></Link>
            <Link href="/community/family" className="rounded-2xl border border-stone-200 bg-white p-5 transition hover:border-gold-500"><p className="text-xs font-semibold uppercase tracking-wider text-gold-700">Family records</p><h2 className="mt-2 font-semibold text-forest-950">Family and household</h2><p className="mt-2 text-sm leading-6 text-stone-500">View verified household, family relationship and Losika records.</p></Link>
            <Link href="/community/services/family-participation" className="rounded-2xl border border-stone-200 bg-white p-5 transition hover:border-gold-500"><p className="text-xs font-semibold uppercase tracking-wider text-gold-700">Family participation</p><h2 className="mt-2 font-semibold text-forest-950">Succession matters</h2><p className="mt-2 text-sm leading-6 text-stone-500">Respond to family participation and succession requests where invited.</p></Link>
            <Link href="/community/notifications" className="rounded-2xl border border-stone-200 bg-white p-5 transition hover:border-gold-500"><p className="text-xs font-semibold uppercase tracking-wider text-gold-700">Your updates</p><h2 className="mt-2 font-semibold text-forest-950">Notifications</h2><p className="mt-2 text-sm leading-6 text-stone-500">Review succession and family participation updates sent to your account.</p></Link>
            <Link href="/community/documents" className="rounded-2xl border border-stone-200 bg-white p-5 transition hover:border-gold-500"><p className="text-xs font-semibold uppercase tracking-wider text-gold-700">Official records</p><h2 className="mt-2 font-semibold text-forest-950">My documents</h2><p className="mt-2 text-sm leading-6 text-stone-500">Open private land supporting files and review issued certificate references.</p></Link>
          </section>

          <section className="mt-6 rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
            <h2 className="font-semibold text-forest-950">Governance document library</h2>
            <p className="mt-2 text-sm text-stone-600">Browse published governance documents from your linked authority.</p>
            <Link href="/community/library" className="mt-3 inline-block font-semibold text-forest-800 underline">Open library</Link>
          </section>
          <section className="mt-6 rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
            <h2 className="font-semibold text-forest-950">My account details</h2>
            <form action={updateCommunityProfile} className="mt-4 grid gap-4 sm:grid-cols-2">
              <div><label htmlFor="fullName" className="mb-1.5 block text-xs font-medium text-stone-600">Display name</label><input id="fullName" name="fullName" required maxLength={160} defaultValue={profile?.full_name ?? ""} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm outline-none focus:border-forest-700" /></div>
              <div><label htmlFor="phone" className="mb-1.5 block text-xs font-medium text-stone-600">Mobile number</label><input id="phone" name="phone" maxLength={25} defaultValue={profile?.phone ?? ""} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm outline-none focus:border-forest-700" /></div>
              <div className="sm:col-span-2"><p className="text-xs text-stone-500">Sign-in email: {user.email ?? "Not available"}. To change your email address, use the account recovery process.</p><button type="submit" className="mt-3 rounded-lg bg-forest-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest-800">Save account details</button></div>
            </form>
          </section>
        </main>
      </div>


    </div>
  );
}
