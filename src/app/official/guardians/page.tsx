import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import {
  createMinorPerson,
  revokeGuardianRepresentation,
  reviewGuardianRepresentation,
  submitGuardianRepresentation,
} from "./actions";

type Person = {
  id: string;
  legal_first_name: string;
  legal_surname: string;
  person_number: string | null;
  date_of_birth: string | null;
  person_status: string;
};
type Representation = {
  id: string;
  minor_person_id: string;
  guardian_person_id: string;
  relationship_id: string | null;
  representation_type: string;
  requested_purposes: string[];
  evidence_reference: string | null;
  evidence_notes: string | null;
  status: "pending" | "approved" | "rejected" | "revoked" | "expired";
  starts_at: string;
  ends_at: string | null;
  submitted_by: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_notes: string | null;
  revoked_at: string | null;
  revocation_reason: string | null;
  created_at: string;
};

const purposeLabels: Record<string, string> = {
  community_registration: "Community registration",
  proof_of_residence: "Proof of residence",
  school_support_letter: "School support letter",
  land_application: "Land application",
  livestock_registration: "Livestock registration",
  other_authority_service: "Other authority service",
};
const typeLabels: Record<string, string> = {
  parent: "Parent",
  legal_guardian: "Legal guardian",
  court_appointed: "Court-appointed guardian",
  caregiver: "Caregiver",
  other: "Other",
};
const messages: Record<string, string> = {
  "minor-created": "Minor person record created. No login account was created.",
  "request-submitted": "Guardian representation request submitted for review.",
  approved: "Representation request approved for authority-record purposes.",
  rejected: "Representation request rejected.",
  revoked: "Representation authorisation revoked.",
  "invalid-minor": "Enter valid details and a date of birth showing the person is under 18.",
  "duplicate-person-number": "That person number is already in use in this authority.",
  "person-not-minor": "The selected person is not currently under 18.",
  "guardian-not-adult": "The selected guardian must be an adult with a recorded date of birth.",
  "guardian-relationship-unverified": "A verified, active parent or guardian relationship is required before submitting this request.",
  "duplicate-open-request": "An open representation request already exists for this guardian and minor.",
  "evidence-reference-required": "An evidence reference must be recorded before approval.",
  "review-reason-required": "A reason is required when rejecting a request.",
  "eligibility-changed": "The minor, guardian or verified relationship no longer meets the approval requirements.",
  "request-expired": "The requested representation period has already ended.",
  "request-not-pending": "Only pending requests can be reviewed.",
  "not-revocable": "Only an approved representation can be revoked.",
  "invalid-request": "Check the representation details and try again.",
  "invalid-review": "Check the review details and try again.",
  "invalid-revocation": "A revocation reason is required.",
  unavailable: "The operation could not be completed. Refresh and try again.",
};
function age(dateOfBirth: string | null): number | null {
  if (!dateOfBirth) return null;
  const today = new Date();
  const birth = new Date(`${dateOfBirth}T00:00:00`);
  let value = today.getFullYear() - birth.getFullYear();
  if (today.getMonth() < birth.getMonth() ||
      (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())) value--;
  return value;
}
function displayName(person: Person | undefined): string {
  return person ? `${person.legal_first_name} ${person.legal_surname}` : "Person record unavailable";
}

export default async function GuardianManagementPage({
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
  const [peopleResult, requestsResult, relationshipsResult] = await Promise.all([
    supabase.schema("makgotla").from("people")
      .select("id,legal_first_name,legal_surname,person_number,date_of_birth,person_status")
      .eq("authority_id", authorityId).eq("person_status", "active")
      .order("legal_surname", { ascending: true }).limit(1000),
    supabase.schema("makgotla").from("guardian_representations")
      .select("id,minor_person_id,guardian_person_id,relationship_id,representation_type,requested_purposes,evidence_reference,evidence_notes,status,starts_at,ends_at,submitted_by,reviewed_by,reviewed_at,review_notes,revoked_at,revocation_reason,created_at")
      .eq("authority_id", authorityId).order("created_at", { ascending: false }).limit(200),
    supabase.schema("makgotla").from("person_relationships")
      .select("id,person_id,related_person_id,relationship_code,relationship_status,verified_at")
      .eq("authority_id", authorityId).eq("relationship_status", "active")
      .not("verified_at", "is", null).in("relationship_code", ["guardian_of", "parent_of"])
      .limit(1000),
  ]);

  const people = (peopleResult.data ?? []) as Person[];
  const requests = (requestsResult.data ?? []) as Representation[];
  const relationships = relationshipsResult.data ?? [];
  const peopleById = new Map(people.map((person) => [person.id, person]));
  const minorPeople = people.filter((person) => age(person.date_of_birth) !== null && (age(person.date_of_birth) as number) < 18);
  const adultPeople = people.filter((person) => age(person.date_of_birth) !== null && (age(person.date_of_birth) as number) >= 18);
  const params = await searchParams;
  const message = params.status ? messages[params.status] : undefined;
  const hasError = Boolean(peopleResult.error || requestsResult.error || relationshipsResult.error);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <main className="min-h-screen bg-[#f7f6f1]">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <div>
            <Link href="/official" className="text-sm font-semibold text-forest-800 hover:text-forest-600">← Governance workspace</Link>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-forest-950">Guardian and minor management</h1>
            <p className="mt-1 text-sm text-stone-500">Create minor person records and review representation requests</p>
          </div>
          <Link href="/official/family" className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-forest-900">Family relationships</Link>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-7 px-5 py-8 sm:px-8">
        {message ? <p role="status" className="rounded-lg border border-stone-200 bg-white px-4 py-3 text-sm text-stone-700">{message}</p> : null}
        {hasError ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">Some guardian or person records could not be loaded. Check database access policies and refresh.</p> : null}

        <div className="grid gap-7 lg:grid-cols-2">
          <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-forest-950">Register a minor</h2>
            <p className="mt-2 text-sm leading-6 text-stone-500">A minor is a person record, not a login account. A date of birth is required and the server verifies that the person is under 18.</p>
            <form action={createMinorPerson} className="mt-5 space-y-4">
              <div><label htmlFor="legalFirstName" className="mb-1.5 block text-sm font-medium text-stone-700">Legal first name *</label><input id="legalFirstName" name="legalFirstName" required maxLength={100} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm" /></div>
              <div><label htmlFor="legalMiddleNames" className="mb-1.5 block text-sm font-medium text-stone-700">Middle names</label><input id="legalMiddleNames" name="legalMiddleNames" maxLength={200} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm" /></div>
              <div><label htmlFor="legalSurname" className="mb-1.5 block text-sm font-medium text-stone-700">Legal surname *</label><input id="legalSurname" name="legalSurname" required maxLength={100} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm" /></div>
              <div><label htmlFor="preferredName" className="mb-1.5 block text-sm font-medium text-stone-700">Preferred name</label><input id="preferredName" name="preferredName" maxLength={100} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm" /></div>
              <div><label htmlFor="personNumber" className="mb-1.5 block text-sm font-medium text-stone-700">Authority person number</label><input id="personNumber" name="personNumber" maxLength={64} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm" /></div>
              <div><label htmlFor="dateOfBirth" className="mb-1.5 block text-sm font-medium text-stone-700">Date of birth *</label><input id="dateOfBirth" name="dateOfBirth" type="date" required max={today} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm" /></div>
              <button type="submit" className="w-full rounded-lg bg-forest-950 px-4 py-3 text-sm font-semibold text-white hover:bg-forest-800">Create minor person record</button>
            </form>
          </section>

          <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-forest-950">Submit a guardian representation request</h2>
            <p className="mt-2 text-sm leading-6 text-stone-500">The guardian must be an adult and have an active, verified parent or guardian relationship to the minor. Evidence is referenced, not uploaded here.</p>
            {minorPeople.length > 0 && adultPeople.length > 0 && relationships.length > 0 ? (
              <form action={submitGuardianRepresentation} className="mt-5 space-y-4">
                <div><label htmlFor="minorPersonId" className="mb-1.5 block text-sm font-medium text-stone-700">Minor *</label><select id="minorPersonId" name="minorPersonId" required className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm"><option value="">Choose minor</option>{minorPeople.map((p) => <option key={p.id} value={p.id}>{displayName(p)}{p.person_number ? ` · ${p.person_number}` : ""}</option>)}</select></div>
                <div><label htmlFor="guardianPersonId" className="mb-1.5 block text-sm font-medium text-stone-700">Guardian *</label><select id="guardianPersonId" name="guardianPersonId" required className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm"><option value="">Choose adult guardian</option>{adultPeople.map((p) => <option key={p.id} value={p.id}>{displayName(p)}{p.person_number ? ` · ${p.person_number}` : ""}</option>)}</select></div>
                <div><label htmlFor="relationshipId" className="mb-1.5 block text-sm font-medium text-stone-700">Verified relationship *</label><select id="relationshipId" name="relationshipId" required className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm"><option value="">Choose verified relationship</option>{relationships.map((r) => <option key={r.id} value={r.id}>{displayName(peopleById.get(r.person_id))} → {displayName(peopleById.get(r.related_person_id))}</option>)}</select></div>
                <div><label htmlFor="representationType" className="mb-1.5 block text-sm font-medium text-stone-700">Representation basis *</label><select id="representationType" name="representationType" required className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm"><option value="">Choose basis</option>{Object.entries(typeLabels).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></div>
                <fieldset><legend className="mb-2 text-sm font-medium text-stone-700">Requested purposes *</legend><div className="grid gap-2 sm:grid-cols-2">{Object.entries(purposeLabels).map(([value,label]) => <label key={value} className="flex items-start gap-2 text-sm text-stone-600"><input type="checkbox" name="purposes" value={value} className="mt-1" />{label}</label>)}</div></fieldset>
                <div><label htmlFor="evidenceReference" className="mb-1.5 block text-sm font-medium text-stone-700">Evidence reference</label><input id="evidenceReference" name="evidenceReference" maxLength={200} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm" placeholder="Offline register / case reference" /></div>
                <div><label htmlFor="evidenceNotes" className="mb-1.5 block text-sm font-medium text-stone-700">Evidence notes</label><textarea id="evidenceNotes" name="evidenceNotes" rows={3} maxLength={2000} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm" placeholder="Record the evidence type and where it was checked. Do not enter ID numbers or sensitive details." /></div>
                <div><label htmlFor="endsAt" className="mb-1.5 block text-sm font-medium text-stone-700">Representation end date (optional)</label><input id="endsAt" name="endsAt" type="date" min={today} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm" /></div>
                <button type="submit" className="w-full rounded-lg bg-forest-950 px-4 py-3 text-sm font-semibold text-white hover:bg-forest-800">Submit for review</button>
              </form>
            ) : (
              <div className="mt-5 rounded-lg bg-amber-50 p-4 text-sm leading-6 text-amber-900">
                Create a minor and an adult person record first. Then record and verify the relationship in the Family relationships register. Only verified active parent or guardian relationships can be selected here.
              </div>
            )}
          </section>
        </div>

        <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="border-b border-stone-100 px-6 py-5"><h2 className="font-semibold text-forest-950">Representation register</h2><p className="mt-1 text-sm text-stone-500">{requests.length} requests · latest 200</p></div>
          {requests.length === 0 ? <div className="px-6 py-14 text-center text-sm text-stone-500">No guardian representation requests have been submitted.</div> : (
            <div className="divide-y divide-stone-100">
              {requests.map((request) => {
                const minor = peopleById.get(request.minor_person_id);
                const guardian = peopleById.get(request.guardian_person_id);
                const expired = request.status === "approved" && request.ends_at !== null && request.ends_at < today;
                const status = expired ? "expired" : request.status;
                return (
                  <article key={request.id} className="px-6 py-5">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div><p className="text-sm font-semibold text-forest-950">{displayName(guardian)} represents {displayName(minor)}</p><p className="mt-1 text-xs text-stone-500">{typeLabels[request.representation_type] ?? request.representation_type} · {request.requested_purposes.map((purpose) => purposeLabels[purpose] ?? purpose).join(", ")}</p><p className="mt-1 text-xs text-stone-400">Submitted {new Date(request.created_at).toLocaleDateString("en-ZA")} · Starts {request.starts_at}{request.ends_at ? ` · Ends ${request.ends_at}` : " · No end date recorded"}</p>{request.evidence_reference ? <p className="mt-2 text-xs text-stone-600">Evidence reference: {request.evidence_reference}</p> : <p className="mt-2 text-xs text-amber-800">Evidence reference outstanding</p>}</div>
                      <span className={`w-fit rounded-full px-2.5 py-1 text-xs font-medium capitalize ${status === "approved" ? "bg-emerald-50 text-emerald-800" : status === "pending" ? "bg-amber-50 text-amber-900" : "bg-stone-100 text-stone-600"}`}>{status}</span>
                    </div>
                    {request.review_notes ? <p className="mt-3 text-xs text-stone-600">Review note: {request.review_notes}</p> : null}
                    {request.revocation_reason ? <p className="mt-3 text-xs text-stone-600">Revocation reason: {request.revocation_reason}</p> : null}
                    {request.status === "pending" ? (
                      <div className="mt-4 border-t border-stone-100 pt-4">
                        <form action={reviewGuardianRepresentation} className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
                          <input type="hidden" name="requestId" value={request.id} />
                          <input name="reviewNotes" maxLength={2000} placeholder="Review notes (required for rejection)" className="min-w-0 rounded-lg border border-stone-300 px-3 py-2 text-sm" />
                          <button name="decision" value="approved" className="rounded-lg bg-forest-950 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800">Approve</button>
                          <button name="decision" value="rejected" className="rounded-lg border border-stone-300 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50">Reject</button>
                        </form>
                      </div>
                    ) : null}
                    {request.status === "approved" && !expired ? (
                      <form action={revokeGuardianRepresentation} className="mt-4 flex flex-col gap-2 border-t border-stone-100 pt-4 sm:flex-row">
                        <input type="hidden" name="requestId" value={request.id} />
                        <input name="revocationReason" required minLength={3} maxLength={2000} placeholder="Reason for revocation" className="min-w-0 flex-1 rounded-lg border border-stone-300 px-3 py-2 text-sm" />
                        <button className="rounded-lg border border-red-300 px-4 py-2 text-xs font-semibold text-red-800 hover:bg-red-50">Revoke representation</button>
                      </form>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
          <strong>Important access boundary:</strong> Approval records authority to represent a minor for the selected administrative purposes only. It does not grant login access, profile access, document access or permission to submit applications through the minor’s account. Guardian portal access remains disabled until separate scoped permissions are implemented and tested across all relevant database policies and application routes. No identity documents are uploaded or stored by this workflow.
        </div>
        <p className="text-xs leading-6 text-stone-500">Restricted to authority administrators. Minor and guardian records are scoped to this authority. Representation decisions are written to the audit log; records are retained through status changes rather than deletion.</p>
      </div>
    </main>
  );
}
