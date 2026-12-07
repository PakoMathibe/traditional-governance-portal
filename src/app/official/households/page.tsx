import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { addHouseholdMember, createHousehold } from "./actions";

type Household = {
  id: string;
  household_code: string | null;
  household_name: string | null;
  village_or_area: string | null;
  address_line_1: string | null;
  household_status: string;
  created_at: string;
};

type Person = {
  id: string;
  legal_first_name: string;
  legal_surname: string;
  date_of_birth: string | null;
  person_number: string | null;
};

type HouseholdMembership = {
  id: string;
  household_id: string;
  person_id: string;
  relationship_to_household: string | null;
  is_household_representative: boolean;
  membership_status: string;
};

const messages: Record<string, string> = {
  "household-created": "Household created.",
  "member-added": "Person added to the household.",
  "already-member": "That person is already an active member of this household.",
  "representative-exists": "This household already has an active representative. The existing designation has been left unchanged.",
  "duplicate-code": "That household code is already in use in this authority.",
  invalid: "Please check the information and try again.",
  unavailable: "The request could not be completed. Please refresh and try again.",
};

export default async function HouseholdsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const access = await verifyOfficialAccess();
  if (access.status === "unauthenticated") redirect("/official-access");
  if (access.status !== "authorised" || access.membership.role_code !== "authority_admin") {
    redirect("/official?error=unauthorised");
  }

  const supabase = await createClient();
  const authorityId = access.membership.authority_id;
  const [householdResult, peopleResult, membershipResult] = await Promise.all([
    supabase.schema("makgotla").from("households")
      .select("id, household_code, household_name, village_or_area, address_line_1, household_status, created_at")
      .eq("authority_id", authorityId).order("created_at", { ascending: false }).limit(100),
    supabase.schema("makgotla").from("people")
      .select("id, legal_first_name, legal_surname, date_of_birth, person_number")
      .eq("authority_id", authorityId).eq("person_status", "active")
      .order("legal_surname", { ascending: true }).limit(500),
    supabase.schema("makgotla").from("household_memberships")
      .select("id, household_id, person_id, relationship_to_household, is_household_representative, membership_status")
      .eq("authority_id", authorityId).eq("membership_status", "active").limit(1000),
  ]);

  const households = (householdResult.data ?? []) as Household[];
  const people = (peopleResult.data ?? []) as Person[];
  const memberships = (membershipResult.data ?? []) as HouseholdMembership[];
  const peopleById = new Map(people.map((person) => [person.id, person]));
  const membersByHousehold = new Map<string, HouseholdMembership[]>();
  for (const membership of memberships) {
    const current = membersByHousehold.get(membership.household_id) ?? [];
    current.push(membership);
    membersByHousehold.set(membership.household_id, current);
  }
  const params = await searchParams;
  const statusMessage = params.status ? messages[params.status] : undefined;
  const hasLoadError = Boolean(householdResult.error || peopleResult.error || membershipResult.error);

  return (
    <main className="min-h-screen bg-[#f7f6f1]">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <div>
            <Link href="/official" className="text-sm font-semibold text-forest-800 hover:text-forest-600">← Governance workspace</Link>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-forest-950">Household register</h1>
            <p className="mt-1 text-sm text-stone-500">Manage households and their recorded members for this authority</p>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">Authority administrator</span>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-7 px-5 py-8 sm:px-8">
        {statusMessage ? <p role="status" className="rounded-lg border border-stone-200 bg-white px-4 py-3 text-sm text-stone-700">{statusMessage}</p> : null}
        {hasLoadError ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">Some household information could not be loaded. Check the database access policies and refresh the page.</p> : null}

        <div className="grid gap-7 lg:grid-cols-[360px_minmax(0,1fr)]">
          <div className="space-y-7">
            <section className="h-fit rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-forest-950">Create a household</h2>
              <p className="mt-1 text-sm leading-6 text-stone-500">A household is a registered household grouping, not a governance unit or a login account.</p>
              <form action={createHousehold} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="householdName" className="mb-1.5 block text-sm font-medium text-stone-700">Household name *</label>
                  <input id="householdName" name="householdName" required maxLength={160} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10" placeholder="e.g. Molefe household" />
                </div>
                <div>
                  <label htmlFor="householdCode" className="mb-1.5 block text-sm font-medium text-stone-700">Household reference code</label>
                  <input id="householdCode" name="householdCode" maxLength={64} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10" />
                </div>
                <div>
                  <label htmlFor="villageOrArea" className="mb-1.5 block text-sm font-medium text-stone-700">Village or area</label>
                  <input id="villageOrArea" name="villageOrArea" maxLength={120} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10" />
                </div>
                <div>
                  <label htmlFor="addressLine1" className="mb-1.5 block text-sm font-medium text-stone-700">Address or location description</label>
                  <input id="addressLine1" name="addressLine1" maxLength={200} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10" />
                </div>
                <button type="submit" className="w-full rounded-lg bg-forest-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-forest-800">Create household</button>
              </form>
            </section>

            <section className="h-fit rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-forest-950">Add a household member</h2>
              <p className="mt-1 text-sm leading-6 text-stone-500">Select an existing person record. Children and adults can be recorded without creating login accounts.</p>
              {households.length && people.length ? (
                <form action={addHouseholdMember} className="mt-5 space-y-4">
                  <div>
                    <label htmlFor="householdId" className="mb-1.5 block text-sm font-medium text-stone-700">Household *</label>
                    <select id="householdId" name="householdId" required className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm">
                      <option value="">Choose household</option>
                      {households.filter((household) => household.household_status === "active").map((household) => <option key={household.id} value={household.id}>{household.household_name ?? household.household_code ?? "Unnamed household"}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="personId" className="mb-1.5 block text-sm font-medium text-stone-700">Person *</label>
                    <select id="personId" name="personId" required className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm">
                      <option value="">Choose person</option>
                      {people.map((person) => <option key={person.id} value={person.id}>{person.legal_first_name} {person.legal_surname}{person.person_number ? ` · ${person.person_number}` : ""}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="relationship" className="mb-1.5 block text-sm font-medium text-stone-700">Relationship to household</label>
                    <select id="relationship" name="relationship" className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm">
                      <option value="">Not specified</option>
                      {["Head of household","Spouse","Partner","Parent","Child","Grandparent","Grandchild","Sibling","Guardian","Dependant","Other relative","Other household member"].map((label) => <option key={label} value={label}>{label}</option>)}
                    </select>
                  </div>
                  <label className="flex items-start gap-3 rounded-lg border border-stone-200 p-3 text-sm text-stone-700">
                    <input type="checkbox" name="isRepresentative" className="mt-0.5 h-4 w-4 rounded border-stone-300 text-forest-900 focus:ring-forest-700" />
                    <span><span className="font-medium">Designate as household representative</span><span className="mt-1 block text-xs leading-5 text-stone-500">This is a household designation only. It does not grant system permissions or official authority.</span></span>
                  </label>
                  <button type="submit" className="w-full rounded-lg bg-forest-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-forest-800">Add household member</button>
                </form>
              ) : <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Create a household and at least one person record before adding members.</p>}
            </section>
          </div>

          <section className="min-w-0 rounded-2xl border border-stone-200 bg-white shadow-sm">
            <div className="flex flex-col justify-between gap-2 border-b border-stone-100 px-6 py-5 sm:flex-row sm:items-center">
              <div><h2 className="font-semibold text-forest-950">Registered households</h2><p className="mt-1 text-sm text-stone-500">{households.length} household records · latest 100</p></div>
              <Link href="/official/people" className="text-sm font-semibold text-forest-800 hover:text-forest-600">Open people register →</Link>
            </div>
            {households.length === 0 ? (
              <div className="px-6 py-16 text-center"><p className="text-sm font-semibold text-stone-700">No households recorded</p><p className="mt-1 text-sm text-stone-500">Create the first household using the form.</p></div>
            ) : (
              <div className="divide-y divide-stone-100">
                {households.map((household) => {
                  const members = membersByHousehold.get(household.id) ?? [];
                  return (
                    <article key={household.id} className="px-6 py-6">
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                        <div><h3 className="font-semibold text-forest-950">{household.household_name ?? "Unnamed household"}</h3><p className="mt-1 text-xs text-stone-500">{household.household_code ? `Reference: ${household.household_code} · ` : ""}{household.village_or_area ?? "Area not recorded"}{household.address_line_1 ? ` · ${household.address_line_1}` : ""}</p></div>
                        <span className="w-fit rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium capitalize text-emerald-800">{household.household_status}</span>
                      </div>
                      <div className="mt-5 border-t border-stone-100 pt-4">
                        <div className="flex items-center justify-between gap-3"><h4 className="text-xs font-semibold uppercase tracking-wider text-stone-500">Household members</h4><span className="text-xs text-stone-400">{members.length} active</span></div>
                        {members.length === 0 ? <p className="mt-3 text-sm text-stone-500">No members have been added.</p> : (
                          <ul className="mt-3 divide-y divide-stone-100">
                            {members.map((membership) => {
                              const person = peopleById.get(membership.person_id);
                              return <li key={membership.id} className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"><div><p className="text-sm font-medium text-stone-800">{person ? `${person.legal_first_name} ${person.legal_surname}` : "Person record unavailable"}</p><p className="mt-0.5 text-xs text-stone-500">{membership.relationship_to_household ?? "Relationship not specified"}</p></div><div className="flex flex-wrap items-center gap-2">{membership.is_household_representative ? <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900">Household representative</span> : null}<span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs text-stone-600">Active</span></div></li>;
                            })}
                          </ul>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
        <p className="text-xs leading-6 text-stone-500">Household membership is separate from community membership, family relationship records, Losika affiliation, employment and governance appointments. This register does not yet provide family relationship verification or household member history editing.</p>
      </div>
    </main>
  );
}
