import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type SelfLink = { authority_id: string; person_id: string };
type Person = {
  id: string;
  authority_id: string;
  person_number: string;
  legal_first_name: string;
  legal_surname: string;
  preferred_name: string | null;
  person_status: string;
};
type Membership = {
  authority_id: string;
  person_id: string;
  membership_number: string | null;
  membership_status: string;
  starts_at: string | null;
  ends_at: string | null;
};
type HouseholdMembership = {
  id: string;
  authority_id: string;
  household_id: string;
  person_id: string;
  relationship_to_household: string | null;
  is_household_representative: boolean;
  membership_status: string;
  starts_at: string | null;
  ends_at: string | null;
};
type Household = {
  id: string;
  authority_id: string;
  household_code: string | null;
  household_name: string | null;
  address_line_1: string | null;
  address_line_2: string | null;
  village_or_area: string | null;
  household_status: string;
};
type Relationship = {
  id: string;
  authority_id: string;
  person_id: string;
  related_person_id: string;
  relationship_code: string;
  relationship_label: string | null;
  relationship_status: string;
  verified_at: string | null;
};
type LosikaMembership = {
  id: string;
  authority_id: string;
  person_id: string;
  losika_group_id: string;
  affiliation_type: string;
  membership_status: string;
  verified_at: string | null;
};
type LosikaGroup = { id: string; authority_id: string; name: string; group_code: string; group_status: string };
type Authority = { id: string; name: string };

function currentDate() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg" }).format(new Date());
}
function dateLabel(value: string) {
  return new Date(value + "T00:00:00").toLocaleDateString("en-ZA", {
    timeZone: "Africa/Johannesburg",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
function activeOnDate(row: { starts_at: string | null; ends_at: string | null }, today: string) {
  return (!row.starts_at || row.starts_at <= today) && (!row.ends_at || row.ends_at >= today);
}
function readable(value: string) {
  return value.replaceAll("_", " ");
}

export default async function CommunityFamilyPage() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const { data: linkData, error: linkError } = await supabase
    .schema("makgotla")
    .from("person_account_links")
    .select("authority_id,person_id")
    .eq("user_id", user.id)
    .eq("link_type", "self")
    .eq("verification_status", "verified")
    .limit(100);

  const links = (linkData ?? []) as SelfLink[];
  const personIds = [...new Set(links.map((link) => link.person_id))];
  const authorityIds = [...new Set(links.map((link) => link.authority_id))];
  const verifiedPairs = new Set(links.map((link) => link.authority_id + ":" + link.person_id));
  const today = currentDate();

  let people: Person[] = [];
  let memberships: Membership[] = [];
  let ownHouseholdLinks: HouseholdMembership[] = [];
  let householdMembers: HouseholdMembership[] = [];
  let households: Household[] = [];
  let relationships: Relationship[] = [];
  let losikaMemberships: LosikaMembership[] = [];
  let losikaGroups: LosikaGroup[] = [];
  let authorities: Authority[] = [];
  let loadError = Boolean(linkError);

  if (personIds.length) {
    const [peopleResult, membershipResult, householdResult, relationshipA, relationshipB, losikaResult, authorityResult] =
      await Promise.all([
        supabase.schema("makgotla").from("people")
          .select("id,authority_id,person_number,legal_first_name,legal_surname,preferred_name,person_status")
          .in("id", personIds),
        supabase.schema("makgotla").from("community_memberships")
          .select("authority_id,person_id,membership_number,membership_status,starts_at,ends_at")
          .in("person_id", personIds),
        supabase.schema("makgotla").from("household_memberships")
          .select("id,authority_id,household_id,person_id,relationship_to_household,is_household_representative,membership_status,starts_at,ends_at")
          .in("person_id", personIds),
        supabase.schema("makgotla").from("person_relationships")
          .select("id,authority_id,person_id,related_person_id,relationship_code,relationship_label,relationship_status,verified_at")
          .in("person_id", personIds),
        supabase.schema("makgotla").from("person_relationships")
          .select("id,authority_id,person_id,related_person_id,relationship_code,relationship_label,relationship_status,verified_at")
          .in("related_person_id", personIds),
        supabase.schema("makgotla").from("person_losika_memberships")
          .select("id,authority_id,person_id,losika_group_id,affiliation_type,membership_status,verified_at")
          .in("person_id", personIds),
        supabase.schema("makgotla").from("traditional_authorities").select("id,name").in("id", authorityIds),
      ]);

    people = ((peopleResult.data ?? []) as Person[]).filter((person) =>
      verifiedPairs.has(person.authority_id + ":" + person.id)
    );
    memberships = ((membershipResult.data ?? []) as Membership[]).filter((item) =>
      verifiedPairs.has(item.authority_id + ":" + item.person_id)
    );
    ownHouseholdLinks = ((householdResult.data ?? []) as HouseholdMembership[]).filter((item) =>
      verifiedPairs.has(item.authority_id + ":" + item.person_id) &&
      item.membership_status === "active" && activeOnDate(item, today)
    );
    relationships = [...(relationshipA.data ?? []), ...(relationshipB.data ?? [])] as Relationship[];
    relationships = [...new Map(relationships.map((item) => [item.id, item])).values()].filter((item) =>
      item.relationship_status === "active" &&
      Boolean(item.verified_at) &&
      (verifiedPairs.has(item.authority_id + ":" + item.person_id) ||
        verifiedPairs.has(item.authority_id + ":" + item.related_person_id))
    );
    losikaMemberships = ((losikaResult.data ?? []) as LosikaMembership[]).filter((item) =>
      verifiedPairs.has(item.authority_id + ":" + item.person_id) &&
      item.membership_status === "active" && Boolean(item.verified_at)
    );
    authorities = (authorityResult.data ?? []) as Authority[];
    loadError = loadError || Boolean(
      peopleResult.error || membershipResult.error || householdResult.error ||
      relationshipA.error || relationshipB.error || losikaResult.error || authorityResult.error
    );
  }

  const householdKeys = new Set(ownHouseholdLinks.map((item) => item.authority_id + ":" + item.household_id));
  const householdIds = [...new Set(ownHouseholdLinks.map((item) => item.household_id))];

  if (householdIds.length) {
    const [householdResult, membersResult] = await Promise.all([
      supabase.schema("makgotla").from("households")
        .select("id,authority_id,household_code,household_name,address_line_1,address_line_2,village_or_area,household_status")
        .in("id", householdIds),
      supabase.schema("makgotla").from("household_memberships")
        .select("id,authority_id,household_id,person_id,relationship_to_household,is_household_representative,membership_status,starts_at,ends_at")
        .in("household_id", householdIds)
        .eq("membership_status", "active"),
    ]);
    households = ((householdResult.data ?? []) as Household[]).filter((item) =>
      householdKeys.has(item.authority_id + ":" + item.id)
    );
    householdMembers = ((membersResult.data ?? []) as HouseholdMembership[]).filter((item) =>
      householdKeys.has(item.authority_id + ":" + item.household_id) && activeOnDate(item, today)
    );
    loadError = loadError || Boolean(householdResult.error || membersResult.error);
  }

  const groupIds = [...new Set(losikaMemberships.map((item) => item.losika_group_id))];
  if (groupIds.length) {
    const { data, error } = await supabase.schema("makgotla").from("losika_groups")
      .select("id,authority_id,name,group_code,group_status").in("id", groupIds);
    losikaGroups = (data ?? []) as LosikaGroup[];
    loadError = loadError || Boolean(error);
  }

  const personName = (personId: string) => {
    const person = people.find((item) => item.id === personId);
    return person
      ? (person.preferred_name || person.legal_first_name) + " " + person.legal_surname
      : "Member details restricted by record permissions";
  };
  const authorityName = (authorityId: string) =>
    authorities.find((item) => item.id === authorityId)?.name ?? "Traditional authority";
  const householdTitle = (household: Household) =>
    household.household_name || household.household_code || "Household record";

  return (
    <main className="min-h-screen bg-[#f7f6f1] text-stone-800">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto max-w-5xl px-5 py-5 sm:px-8">
          <Link href="/community" className="text-sm font-semibold text-forest-800">← My Makgotla</Link>
          <p className="mt-3 text-xs font-semibold uppercase tracking-[0.16em] text-gold-700">Your community records</p>
          <h1 className="mt-1 text-2xl font-semibold text-forest-950">My family and household</h1>
          <p className="mt-1 text-sm text-stone-500">View the family, household and Losika records linked to your verified community identity.</p>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-6 px-5 py-7 sm:px-8">
        {loadError ? (
          <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Some records could not be loaded. Refresh the page or contact your authority if the problem continues.
          </p>
        ) : null}

        {people.length === 0 ? (
          <section className="rounded-2xl border border-amber-200 bg-white p-6">
            <h2 className="font-semibold text-forest-950">Your community identity is not yet verified</h2>
            <p className="mt-2 text-sm leading-6 text-stone-600">
              Family and household records are shown only after your authority verifies the link between your login and its person record.
              Contact your authority if you believe your records should already be available.
            </p>
            <Link href="/community" className="mt-4 inline-flex text-sm font-semibold text-forest-800 underline underline-offset-4">Return to your dashboard</Link>
          </section>
        ) : (
          <>
            <section className="grid gap-3 sm:grid-cols-3">
              <article className="rounded-xl border border-stone-200 bg-white p-5">
                <p className="text-xs text-stone-500">Verified person records</p>
                <p className="mt-2 text-2xl font-semibold text-forest-950">{people.length}</p>
              </article>
              <article className="rounded-xl border border-stone-200 bg-white p-5">
                <p className="text-xs text-stone-500">Active community memberships</p>
                <p className="mt-2 text-2xl font-semibold text-forest-950">
                  {memberships.filter((item) => item.membership_status === "active" && activeOnDate(item, today)).length}
                </p>
              </article>
              <article className="rounded-xl border border-stone-200 bg-white p-5">
                <p className="text-xs text-stone-500">Linked households</p>
                <p className="mt-2 text-2xl font-semibold text-forest-950">{households.length}</p>
              </article>
            </section>

            <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
              <h2 className="font-semibold text-forest-950">My community identities</h2>
              <div className="mt-4 divide-y divide-stone-100">
                {people.map((person) => {
                  const member = memberships.find((item) => item.authority_id === person.authority_id && item.person_id === person.id);
                  return (
                    <article key={person.id} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-medium text-stone-800">{personName(person.id)}</p>
                          <p className="mt-1 text-xs text-stone-500">{authorityName(person.authority_id)} · Person reference {person.person_number}</p>
                        </div>
                        <span className="rounded-full bg-cream-100 px-3 py-1 text-xs font-semibold capitalize text-stone-700">{readable(person.person_status)}</span>
                      </div>
                      <p className="mt-2 text-xs text-stone-500">
                        Membership: {member?.membership_number || "Reference not issued"} · {member ? readable(member.membership_status) : "No membership record"}
                      </p>
                    </article>
                  );
                })}
              </div>
            </section>

            <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-semibold text-forest-950">Households</h2>
                  <p className="mt-1 text-xs text-stone-500">Only household records linked to your verified person identity are included.</p>
                </div>
              </div>
              {households.length === 0 ? (
                <p className="mt-4 rounded-xl bg-cream-50 p-4 text-sm text-stone-500">No active household membership is linked to your account.</p>
              ) : (
                <div className="mt-4 space-y-4">
                  {households.map((household) => {
                    const members = householdMembers.filter((item) => item.household_id === household.id && item.authority_id === household.authority_id);
                    return (
                      <article key={household.id} className="rounded-xl border border-stone-200 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h3 className="font-semibold text-forest-950">{householdTitle(household)}</h3>
                            <p className="mt-1 text-sm text-stone-600">{household.village_or_area || "Area not recorded"}</p>
                            <p className="mt-1 text-xs text-stone-500">{authorityName(household.authority_id)} · {readable(household.household_status)}</p>
                          </div>
                          <span className="rounded-full bg-cream-100 px-3 py-1 text-xs font-semibold text-stone-700">{members.length} linked record{members.length === 1 ? "" : "s"}</span>
                        </div>
                        {household.address_line_1 ? (
                          <p className="mt-3 text-sm text-stone-600">
                            {[household.address_line_1, household.address_line_2].filter(Boolean).join(", ")}
                          </p>
                        ) : null}
                        <div className="mt-4 divide-y divide-stone-100 border-t border-stone-100">
                          {members.map((member) => (
                            <div key={member.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                              <div>
                                <p className="text-sm font-medium text-stone-800">{personName(member.person_id)}</p>
                                <p className="mt-0.5 text-xs text-stone-500">
                                  {member.relationship_to_household || (member.is_household_representative ? "Household representative" : "Household member")}
                                </p>
                              </div>
                              {member.is_household_representative ? (
                                <span className="text-xs font-semibold text-forest-800">Representative</span>
                              ) : null}
                            </div>
                          ))}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="grid gap-4 sm:grid-cols-2">
              <article className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
                <h2 className="font-semibold text-forest-950">Verified family relationships</h2>
                {relationships.length === 0 ? (
                  <p className="mt-3 text-sm text-stone-500">No active, verified family relationship records are linked to your person identity.</p>
                ) : (
                  <ul className="mt-3 divide-y divide-stone-100">
                    {relationships.map((relationship) => {
                      const isPrimary = verifiedPairs.has(relationship.authority_id + ":" + relationship.person_id);
                      const otherId = isPrimary ? relationship.related_person_id : relationship.person_id;
                      return (
                        <li key={relationship.id} className="py-3 first:pt-0">
                          <p className="text-sm font-medium text-stone-800">{personName(otherId)}</p>
                          <p className="mt-1 text-xs text-stone-500">
                            {relationship.relationship_label || readable(relationship.relationship_code)}
                            {isPrimary ? "" : " · Relationship recorded from the other family member's record"}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                )}
                <p className="mt-3 text-xs leading-5 text-stone-500">Names and personal details are displayed only when the database permissions allow your account to view them.</p>
              </article>

              <article className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
                <h2 className="font-semibold text-forest-950">Losika affiliation</h2>
                {losikaMemberships.length === 0 ? (
                  <p className="mt-3 text-sm text-stone-500">No active, verified Losika affiliation is recorded against your person identity.</p>
                ) : (
                  <ul className="mt-3 divide-y divide-stone-100">
                    {losikaMemberships.map((membership) => {
                      const group = losikaGroups.find((item) => item.id === membership.losika_group_id && item.authority_id === membership.authority_id);
                      return (
                        <li key={membership.id} className="py-3 first:pt-0">
                          <p className="text-sm font-medium text-stone-800">{group?.name || "Losika record"}</p>
                          <p className="mt-1 text-xs text-stone-500">{membership.affiliation_type.replaceAll("_", " ")} · {group?.group_code || "Reference not recorded"}</p>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </article>
            </section>
          </>
        )}

        <section className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <h2 className="text-sm font-semibold text-amber-950">Need a record corrected?</h2>
          <p className="mt-1 text-sm leading-6 text-amber-900">
            Family relationships, household membership and Losika affiliation are maintained by authorised officials.
            This portal is read-only for these records. Contact your authority to request a correction or verification.
          </p>
        </section>
      </div>
    </main>
  );
}
