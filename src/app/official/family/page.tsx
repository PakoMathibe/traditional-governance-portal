import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { createPersonRelationship, reviewPersonRelationship } from "./actions";

type Person = { id: string; legal_first_name: string; legal_surname: string; person_number: string | null; date_of_birth: string | null };
type Relationship = {
  id: string;
  person_id: string;
  related_person_id: string;
  relationship_code: string;
  relationship_label: string | null;
  relationship_status: "active" | "disputed" | "ended";
  starts_at: string | null;
  ends_at: string | null;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
};

const labels: Record<string, string> = {
  parent_of: "is parent of", child_of: "is child of", spouse_of: "is spouse of",
  partner_of: "is partner of", sibling_of: "is sibling of", guardian_of: "is guardian of",
  dependant_of: "is dependant of", grandparent_of: "is grandparent of",
  grandchild_of: "is grandchild of", other_relative_of: "is related to",
};
const messages: Record<string, string> = {
  "relationship-added": "Relationship recorded. It remains unverified until reviewed.",
  "relationship-verified": "Relationship verified and reviewer recorded.",
  "relationship-disputed": "Relationship marked as disputed. Its verified status has been cleared.",
  "relationship-ended": "Relationship ended. Its historical record has been retained.",
  duplicate: "This active relationship is already recorded.",
  "already-verified": "This relationship has already been verified.",
  "already-ended": "This relationship has already ended.",
  "not-found": "Relationship record not found in this authority.",
  "invalid-state": "This relationship cannot be reviewed in its current state.",
  invalid: "Please check the information and try again.",
  unavailable: "The request could not be completed. Please refresh and try again.",
};

export default async function FamilyRelationshipsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const access = await verifyOfficialAccess();
  if (access.status === "unauthenticated") redirect("/official-access");
  if (access.status !== "authorised" || access.membership.role_code !== "authority_admin") redirect("/official?error=unauthorised");

  const supabase = await createClient();
  const authorityId = access.membership.authority_id;
  const [peopleResult, relationshipResult] = await Promise.all([
    supabase.schema("makgotla").from("people")
      .select("id, legal_first_name, legal_surname, person_number, date_of_birth")
      .eq("authority_id", authorityId).in("person_status", ["active", "deceased"])
      .order("legal_surname", { ascending: true }).limit(1000),
    supabase.schema("makgotla").from("person_relationships")
      .select("id, person_id, related_person_id, relationship_code, relationship_label, relationship_status, starts_at, ends_at, verified_by, verified_at, created_at")
      .eq("authority_id", authorityId).order("created_at", { ascending: false }).limit(1000),
  ]);

  const people = (peopleResult.data ?? []) as Person[];
  const relationships = (relationshipResult.data ?? []) as Relationship[];
  const peopleById = new Map(people.map((person) => [person.id, person]));
  const params = await searchParams;
  const message = params.status ? messages[params.status] : undefined;
  const hasError = Boolean(peopleResult.error || relationshipResult.error);

  return (
    <main className="min-h-screen bg-[#f7f6f1]">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <div>
            <Link href="/official" className="text-sm font-semibold text-forest-800 hover:text-forest-600">← Governance workspace</Link>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-forest-950">Family relationships</h1>
            <p className="mt-1 text-sm text-stone-500">Record and review relationships between people in this authority</p>
          </div>
          <Link href="/official/households" className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-forest-900">Household register</Link>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-7 px-5 py-8 sm:px-8">
        {message ? <p role="status" className="rounded-lg border border-stone-200 bg-white px-4 py-3 text-sm text-stone-700">{message}</p> : null}
        {hasError ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">Some family records could not be loaded. Check database policies and refresh.</p> : null}

        <div className="grid gap-7 lg:grid-cols-[380px_minmax(0,1fr)]">
          <section className="h-fit rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-forest-950">Record a relationship</h2>
            <p className="mt-2 text-sm leading-6 text-stone-500">Relationships are directional. For example, “A is parent of B”. Record the reverse relationship separately only where it is useful to the authority&apos;s records.</p>
            {people.length >= 2 ? (
              <form action={createPersonRelationship} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="personId" className="mb-1.5 block text-sm font-medium text-stone-700">Person *</label>
                  <select id="personId" name="personId" required className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm">
                    <option value="">Choose person</option>
                    {people.map((p) => <option key={p.id} value={p.id}>{p.legal_first_name} {p.legal_surname}{p.person_number ? ` · ${p.person_number}` : ""}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="relationshipCode" className="mb-1.5 block text-sm font-medium text-stone-700">Relationship *</label>
                  <select id="relationshipCode" name="relationshipCode" required className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm">
                    <option value="">Choose relationship</option>
                    {Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="relatedPersonId" className="mb-1.5 block text-sm font-medium text-stone-700">Related person *</label>
                  <select id="relatedPersonId" name="relatedPersonId" required className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm">
                    <option value="">Choose related person</option>
                    {people.map((p) => <option key={p.id} value={p.id}>{p.legal_first_name} {p.legal_surname}{p.person_number ? ` · ${p.person_number}` : ""}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="relationshipLabel" className="mb-1.5 block text-sm font-medium text-stone-700">Additional description (optional)</label>
                  <input id="relationshipLabel" name="relationshipLabel" maxLength={120} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm" placeholder="e.g. maternal grandfather" />
                </div>
                <button type="submit" className="w-full rounded-lg bg-forest-950 px-4 py-3 text-sm font-semibold text-white hover:bg-forest-800">Record relationship</button>
              </form>
            ) : <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">At least two person records are required before a relationship can be recorded. Create people in the people register.</p>}
            <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-950">
              Guardian relationships are recorded as family facts only. This feature does not grant a guardian access to a minor’s account, profile or applications. Guardian authority and scoped access require a separate verification and authorisation workflow.
            </div>
          </section>

          <section className="min-w-0 rounded-2xl border border-stone-200 bg-white shadow-sm">
            <div className="border-b border-stone-100 px-6 py-5">
              <h2 className="font-semibold text-forest-950">Relationship register</h2>
              <p className="mt-1 text-sm text-stone-500">{relationships.length} records · latest 1,000</p>
            </div>
            {relationships.length === 0 ? (
              <div className="px-6 py-16 text-center"><p className="text-sm font-semibold text-stone-700">No family relationships recorded</p><p className="mt-1 text-sm text-stone-500">Use the form to record the first relationship.</p></div>
            ) : (
              <div className="divide-y divide-stone-100">
                {relationships.map((r) => {
                  const person = peopleById.get(r.person_id);
                  const related = peopleById.get(r.related_person_id);
                  const verified = Boolean(r.verified_at);
                  return (
                    <article key={r.id} className="px-6 py-5">
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-forest-950">{person ? `${person.legal_first_name} ${person.legal_surname}` : "Person record unavailable"} <span className="font-normal text-stone-500">{labels[r.relationship_code] ?? r.relationship_code.replaceAll("_", " ")}</span> {related ? `${related.legal_first_name} ${related.legal_surname}` : "Related person unavailable"}</p>
                          {r.relationship_label ? <p className="mt-1 text-xs text-stone-500">{r.relationship_label}</p> : null}
                          <p className="mt-1 text-xs text-stone-400">Recorded {new Date(r.created_at).toLocaleDateString("en-ZA")}{r.starts_at ? ` · Effective ${r.starts_at}` : ""}{r.ends_at ? ` · Ended ${r.ends_at}` : ""}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${r.relationship_status === "active" ? "bg-emerald-50 text-emerald-800" : r.relationship_status === "disputed" ? "bg-amber-50 text-amber-900" : "bg-stone-100 text-stone-600"}`}>{r.relationship_status}</span>
                          <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${verified ? "bg-blue-50 text-blue-800" : "bg-stone-100 text-stone-600"}`}>{verified ? "Verified" : "Unverified"}</span>
                        </div>
                      </div>
                      {r.relationship_status !== "ended" ? (
                        <div className="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-3">
                          {r.relationship_status === "active" && !verified ? (
                            <form action={reviewPersonRelationship}>
                              <input type="hidden" name="relationshipId" value={r.id} />
                              <input type="hidden" name="reviewAction" value="verify" />
                              <button className="rounded-lg bg-forest-950 px-3 py-2 text-xs font-semibold text-white hover:bg-forest-800">Verify relationship</button>
                            </form>
                          ) : null}
                          <form action={reviewPersonRelationship}>
                            <input type="hidden" name="relationshipId" value={r.id} />
                            <input type="hidden" name="reviewAction" value="dispute" />
                            <button className="rounded-lg border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-50">Mark disputed</button>
                          </form>
                          <form action={reviewPersonRelationship}>
                            <input type="hidden" name="relationshipId" value={r.id} />
                            <input type="hidden" name="reviewAction" value="end" />
                            <button className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50">End relationship</button>
                          </form>
                        </div>
                      ) : null}
                      {verified ? <p className="mt-2 text-xs text-blue-700">Verification recorded on {new Date(r.verified_at as string).toLocaleDateString("en-ZA")}.</p> : null}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
        <p className="text-xs leading-6 text-stone-500">Relationship history is retained by changing status rather than deleting the record. This register is restricted to authority administrators. People records and relationships are not automatically shared across traditional authorities.</p>
      </div>
    </main>
  );
}
