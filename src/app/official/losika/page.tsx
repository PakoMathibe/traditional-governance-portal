import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { addLosikaMember, createLosikaGroup, reviewLosikaMembership, updateLosikaGroupStatus } from "./actions";

type Person = { id: string; legal_first_name: string; legal_surname: string; person_number: string | null; person_status: string };
type LosikaGroup = { id: string; group_code: string | null; name: string; description: string | null; group_status: "active" | "inactive" | "archived"; created_at: string };
type LosikaMembership = {
  id: string; person_id: string; losika_group_id: string; affiliation_type: string | null;
  membership_status: "active" | "disputed" | "ended"; starts_at: string | null; ends_at: string | null;
  verified_by: string | null; verified_at: string | null; created_at: string;
};

const messages: Record<string, string> = {
  "group-created": "Losika/clan group created.",
  "group-updated": "Group status updated.",
  "affiliation-added": "Person affiliation recorded. It remains unverified until reviewed.",
  "affiliation-verified": "Affiliation verified.",
  "affiliation-disputed": "Affiliation marked as disputed; verification has been cleared.",
  "affiliation-ended": "Affiliation ended. The historical record has been retained.",
  "duplicate-code": "That group code is already in use in this authority.",
  "already-affiliated": "This person already has an active affiliation with this group.",
  "already-verified": "This affiliation has already been verified.",
  "already-ended": "This affiliation has already ended.",
  "not-found": "The selected record was not found in this authority.",
  "invalid-state": "This affiliation cannot be verified in its current state.",
  "archived-group": "An archived group cannot be reactivated. Create a new group if required.",
  unchanged: "The group already has that status.",
  "invalid-group": "Enter a group name and check the optional fields.",
  "invalid-membership": "Choose an active group and a valid person from this authority.",
  "invalid-review": "The review request is invalid.",
  "invalid-group-status": "The requested group status is invalid.",
  invalid: "Please check the information and try again.",
  unavailable: "The request could not be completed. Refresh and try again.",
};

function personName(person: Person | undefined) {
  return person ? `${person.legal_first_name} ${person.legal_surname}` : "Person record unavailable";
}

export default async function LosikaManagementPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const access = await verifyOfficialAccess();
  if (access.status === "unauthenticated") redirect("/official-access");
  if (access.status !== "authorised" || access.membership.role_code !== "authority_admin") {
    redirect("/official?error=unauthorised");
  }

  const supabase = await createClient();
  const authorityId = access.membership.authority_id;
  const [groupsResult, peopleResult, membershipsResult] = await Promise.all([
    supabase.schema("makgotla").from("losika_groups")
      .select("id,group_code,name,description,group_status,created_at")
      .eq("authority_id", authorityId).order("name", { ascending: true }).limit(500),
    supabase.schema("makgotla").from("people")
      .select("id,legal_first_name,legal_surname,person_number,person_status")
      .eq("authority_id", authorityId).in("person_status", ["active", "deceased"])
      .order("legal_surname", { ascending: true }).limit(1000),
    supabase.schema("makgotla").from("person_losika_memberships")
      .select("id,person_id,losika_group_id,affiliation_type,membership_status,starts_at,ends_at,verified_by,verified_at,created_at")
      .eq("authority_id", authorityId).order("created_at", { ascending: false }).limit(2000),
  ]);

  const groups = (groupsResult.data ?? []) as LosikaGroup[];
  const people = (peopleResult.data ?? []) as Person[];
  const memberships = (membershipsResult.data ?? []) as LosikaMembership[];
  const peopleById = new Map(people.map((person) => [person.id, person]));
  const groupsById = new Map(groups.map((group) => [group.id, group]));
  const params = await searchParams;
  const message = params.status ? messages[params.status] : undefined;
  const hasError = Boolean(groupsResult.error || peopleResult.error || membershipsResult.error);
  const activeGroups = groups.filter((group) => group.group_status === "active");

  return (
    <main className="min-h-screen bg-[#f7f6f1]">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-5 py-5 sm:flex-row sm:items-center sm:px-8">
          <div>
            <Link href="/official" className="text-sm font-semibold text-forest-800 hover:text-forest-600">← Governance workspace</Link>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-forest-950">Losika and clan management</h1>
            <p className="mt-1 text-sm text-stone-500">Maintain collective affiliations separately from households and family relationships</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/official/family" className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-forest-900">Family relationships</Link>
            <Link href="/official/households" className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-forest-900">Households</Link>
            <Link href="/official/losika/governance" className="rounded-lg border border-forest-300 bg-forest-50 px-3 py-2 text-xs font-semibold text-forest-900">Governance and lineage</Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-7 px-5 py-8 sm:px-8">
        {message ? <p role="status" className="rounded-lg border border-stone-200 bg-white px-4 py-3 text-sm text-stone-700">{message}</p> : null}
        {hasError ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">Some Losika records could not be loaded. Check database access policies and refresh.</p> : null}

        <div className="grid gap-7 lg:grid-cols-[360px_minmax(0,1fr)]">
          <section className="h-fit rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-forest-950">Register a Losika or clan</h2>
            <p className="mt-2 text-sm leading-6 text-stone-500">Create a collective within this authority. Use the community’s recognised name and terminology; do not assume every authority uses the same clan structure.</p>
            <form action={createLosikaGroup} className="mt-5 space-y-4">
              <div><label htmlFor="groupName" className="mb-1.5 block text-sm font-medium text-stone-700">Name *</label><input id="groupName" name="name" required minLength={2} maxLength={160} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm" /></div>
              <div><label htmlFor="groupCode" className="mb-1.5 block text-sm font-medium text-stone-700">Reference code</label><input id="groupCode" name="groupCode" maxLength={64} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm" /></div>
              <div><label htmlFor="groupDescription" className="mb-1.5 block text-sm font-medium text-stone-700">Description</label><textarea id="groupDescription" name="description" rows={3} maxLength={2000} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm" /></div>
              <button type="submit" className="w-full rounded-lg bg-forest-950 px-4 py-3 text-sm font-semibold text-white hover:bg-forest-800">Create group</button>
            </form>
          </section>

          <section className="min-w-0 rounded-2xl border border-stone-200 bg-white shadow-sm">
            <div className="border-b border-stone-100 px-6 py-5">
              <h2 className="font-semibold text-forest-950">Losika and clan register</h2>
              <p className="mt-1 text-sm text-stone-500">{groups.length} groups · latest 500</p>
            </div>
            {groups.length === 0 ? <div className="px-6 py-14 text-center text-sm text-stone-500">No Losika or clan groups have been registered.</div> : (
              <div className="divide-y divide-stone-100">
                {groups.map((group) => {
                  const memberCount = memberships.filter((membership) => membership.losika_group_id === group.id && membership.membership_status === "active").length;
                  return (
                    <article key={group.id} className="px-6 py-5">
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-forest-950">{group.name}</h3>
                          <p className="mt-1 text-xs text-stone-500">{group.group_code ? `Code: ${group.group_code} · ` : ""}{memberCount} active affiliation records</p>
                          {group.description ? <p className="mt-2 text-sm leading-6 text-stone-600">{group.description}</p> : null}
                        </div>
                        <span className={`w-fit rounded-full px-2.5 py-1 text-xs font-medium capitalize ${group.group_status === "active" ? "bg-emerald-50 text-emerald-800" : "bg-stone-100 text-stone-600"}`}>{group.group_status}</span>
                      </div>
                      {group.group_status !== "archived" ? (
                        <form action={updateLosikaGroupStatus} className="mt-3 flex flex-wrap items-center gap-2">
                          <input type="hidden" name="groupId" value={group.id} />
                          {group.group_status === "active" ? <button name="groupStatus" value="inactive" className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50">Make inactive</button> : <button name="groupStatus" value="active" className="rounded-lg border border-emerald-300 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50">Reactivate</button>}
                          <button name="groupStatus" value="archived" className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-50">Archive group</button>
                        </form>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-forest-950">Record a person’s affiliation</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-stone-500">A person may have more than one Losika affiliation where the community’s recognised practice allows it. Each affiliation is a separate record. It does not create a login, household membership, office or system permission.</p>
          {activeGroups.length > 0 && people.length > 0 ? (
            <form action={addLosikaMember} className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div><label htmlFor="personId" className="mb-1.5 block text-sm font-medium text-stone-700">Person *</label><select id="personId" name="personId" required className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm"><option value="">Choose person</option>{people.map((person) => <option key={person.id} value={person.id}>{personName(person)}{person.person_number ? ` · ${person.person_number}` : ""}</option>)}</select></div>
              <div><label htmlFor="groupId" className="mb-1.5 block text-sm font-medium text-stone-700">Losika / clan *</label><select id="groupId" name="groupId" required className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm"><option value="">Choose group</option>{activeGroups.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}</select></div>
              <div><label htmlFor="affiliationType" className="mb-1.5 block text-sm font-medium text-stone-700">Affiliation description</label><input id="affiliationType" name="affiliationType" maxLength={120} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm" placeholder="Optional context" /></div>
              <div><label htmlFor="startsAt" className="mb-1.5 block text-sm font-medium text-stone-700">Effective date</label><input id="startsAt" name="startsAt" type="date" className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm" /></div>
              <div className="sm:col-span-2 lg:col-span-4"><button type="submit" className="rounded-lg bg-forest-950 px-5 py-3 text-sm font-semibold text-white hover:bg-forest-800">Record affiliation</button></div>
            </form>
          ) : <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Create an active Losika/clan group and at least one person record first.</p>}
        </section>

        <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="border-b border-stone-100 px-6 py-5"><h2 className="font-semibold text-forest-950">Affiliation register</h2><p className="mt-1 text-sm text-stone-500">{memberships.length} records · latest 2,000</p></div>
          {memberships.length === 0 ? <div className="px-6 py-14 text-center text-sm text-stone-500">No person affiliations have been recorded.</div> : (
            <div className="divide-y divide-stone-100">
              {memberships.map((membership) => {
                const verified = Boolean(membership.verified_at);
                const group = groupsById.get(membership.losika_group_id);
                return (
                  <article key={membership.id} className="px-6 py-5">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div>
                        <p className="text-sm font-semibold text-forest-950">{personName(peopleById.get(membership.person_id))} <span className="font-normal text-stone-500">— affiliated with</span> {group?.name ?? "Group record unavailable"}</p>
                        {membership.affiliation_type ? <p className="mt-1 text-xs text-stone-500">{membership.affiliation_type}</p> : null}
                        <p className="mt-1 text-xs text-stone-400">Recorded {new Date(membership.created_at).toLocaleDateString("en-ZA")}{membership.starts_at ? ` · Effective ${membership.starts_at}` : ""}{membership.ends_at ? ` · Ended ${membership.ends_at}` : ""}</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${membership.membership_status === "active" ? "bg-emerald-50 text-emerald-800" : membership.membership_status === "disputed" ? "bg-amber-50 text-amber-900" : "bg-stone-100 text-stone-600"}`}>{membership.membership_status}</span>
                        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${verified ? "bg-blue-50 text-blue-800" : "bg-stone-100 text-stone-600"}`}>{verified ? "Verified" : "Unverified"}</span>
                      </div>
                    </div>
                    {membership.membership_status !== "ended" ? (
                      <div className="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-3">
                        {membership.membership_status === "active" && !verified ? (
                          <form action={reviewLosikaMembership}><input type="hidden" name="membershipId" value={membership.id} /><input type="hidden" name="reviewAction" value="verify" /><button className="rounded-lg bg-forest-950 px-3 py-2 text-xs font-semibold text-white hover:bg-forest-800">Verify affiliation</button></form>
                        ) : null}
                        <form action={reviewLosikaMembership}><input type="hidden" name="membershipId" value={membership.id} /><input type="hidden" name="reviewAction" value="dispute" /><button className="rounded-lg border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-50">Mark disputed</button></form>
                        <form action={reviewLosikaMembership}><input type="hidden" name="membershipId" value={membership.id} /><input type="hidden" name="reviewAction" value="end" /><button className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50">End affiliation</button></form>
                      </div>
                    ) : null}
                    {verified ? <p className="mt-2 text-xs text-blue-700">Verified on {new Date(membership.verified_at as string).toLocaleDateString("en-ZA")}.</p> : null}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
          <strong>Governance distinction:</strong> Losika/clan affiliation is not household membership, a parent/guardian relationship, a community membership or a governance appointment. No access or authority is granted by recording an affiliation.
        </div>
        <p className="text-xs leading-6 text-stone-500">Restricted to authority administrators. Records are scoped to this traditional authority. The interface preserves history through status changes and does not offer deletion.</p>
      </div>
    </main>
  );
}
