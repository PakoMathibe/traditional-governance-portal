import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { createLosikaBranch, createLosikaLeadershipAppointment, reviewLosikaLeadershipAppointment, updateLosikaBranchStatus } from "./actions";

type Group = { id: string; name: string; group_status: string };
type Branch = { id: string; losika_group_id: string; parent_branch_id: string | null; branch_type: string; name: string; branch_code: string | null; description: string | null; branch_status: string; created_at: string };
type Person = { id: string; legal_first_name: string; legal_surname: string };
type Membership = { id: string; person_id: string; losika_group_id: string; membership_status: string; verified_at: string | null };
type Appointment = { id: string; losika_group_id: string; branch_id: string | null; person_losika_membership_id: string; succeeds_appointment_id: string | null; role_title: string; appointment_basis: string | null; appointment_status: string; starts_at: string; ends_at: string | null; notes: string | null; verified_at: string | null; verified_by: string | null; created_at: string };

const messages: Record<string, string> = {
  "branch-created": "Lineage branch created and audit event recorded.",
  "branch-updated": "Branch status updated and audit event recorded.",
  "appointment-created": "Leadership appointment recorded as unverified.",
  "appointment-verified": "Leadership appointment verified and recorded in the audit trail.",
  "appointment-disputed": "Appointment marked disputed; verification cleared and audit event recorded.",
  "appointment-ended": "Appointment ended. Its history has been retained.",
  "invalid-branch": "Check the branch details and selected Losika.",
  "invalid-group": "Choose an active Losika group.",
  "invalid-parent": "The parent branch must be active and belong to the selected Losika.",
  "duplicate-branch-code": "That branch code is already in use.",
  "invalid-branch-status": "The requested branch status is invalid.",
  "archived-branch": "An archived branch cannot be reactivated.",
  "invalid-appointment": "Check the appointment details and date.",
  "invalid-predecessor": "A predecessor must be an ended appointment for the same Losika and role, ending no later than the new appointment starts.",
  "unverified-affiliation": "A leadership appointment requires an active, verified affiliation in the same Losika.",
  "already-verified": "This appointment is already verified.",
  "already-ended": "This appointment has already ended.",
  "invalid-review": "The review request is invalid.",
  "invalid-state": "This appointment cannot be verified in its current state.",
  "not-found": "The selected record was not found in this authority.",
  unchanged: "The record already has that status.",
  unavailable: "The request could not be completed. Refresh and try again.",
};

export default async function LosikaGovernancePage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const access = await verifyOfficialAccess();
  if (access.status === "unauthenticated") redirect("/official-access");
  if (access.status !== "authorised" || access.membership.role_code !== "authority_admin") redirect("/official?error=unauthorised");

  const supabase = await createClient();
  const authorityId = access.membership.authority_id;
  const [groupsResult, branchesResult, peopleResult, membershipsResult, appointmentsResult] = await Promise.all([
    supabase.schema("makgotla").from("losika_groups").select("id,name,group_status").eq("authority_id", authorityId).order("name").limit(500),
    supabase.schema("makgotla").from("losika_branches").select("id,losika_group_id,parent_branch_id,branch_type,name,branch_code,description,branch_status,created_at").eq("authority_id", authorityId).order("created_at", { ascending: false }).limit(2000),
    supabase.schema("makgotla").from("people").select("id,legal_first_name,legal_surname").eq("authority_id", authorityId).order("legal_surname").limit(1000),
    supabase.schema("makgotla").from("person_losika_memberships").select("id,person_id,losika_group_id,membership_status,verified_at").eq("authority_id", authorityId).order("created_at", { ascending: false }).limit(2000),
    supabase.schema("makgotla").from("losika_leadership_appointments").select("id,losika_group_id,branch_id,person_losika_membership_id,succeeds_appointment_id,role_title,appointment_basis,appointment_status,starts_at,ends_at,notes,verified_at,verified_by,created_at").eq("authority_id", authorityId).order("starts_at", { ascending: false }).limit(2000),
  ]);

  const groups = (groupsResult.data ?? []) as Group[];
  const branches = (branchesResult.data ?? []) as Branch[];
  const people = (peopleResult.data ?? []) as Person[];
  const memberships = (membershipsResult.data ?? []) as Membership[];
  const appointments = (appointmentsResult.data ?? []) as Appointment[];
  const groupById = new Map(groups.map((item) => [item.id, item]));
  const branchById = new Map(branches.map((item) => [item.id, item]));
  const peopleById = new Map(people.map((item) => [item.id, item]));
  const membershipById = new Map(memberships.map((item) => [item.id, item]));
  const params = await searchParams;
  const message = params.status ? messages[params.status] : undefined;
  const hasError = Boolean(groupsResult.error || branchesResult.error || peopleResult.error || membershipsResult.error || appointmentsResult.error);
  const activeGroups = groups.filter((item) => item.group_status === "active");
  const verifiedMemberships = memberships.filter((item) => item.membership_status === "active" && item.verified_at);
  const personLabel = (membership: Membership | undefined) => {
    const person = membership ? peopleById.get(membership.person_id) : undefined;
    return person ? `${person.legal_first_name} ${person.legal_surname}` : "Person record unavailable";
  };

  return (
    <main className="min-h-screen bg-[#f7f6f1]">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-5 py-5 sm:flex-row sm:items-center sm:px-8">
          <div><Link href="/official/losika" className="text-sm font-semibold text-forest-800 hover:text-forest-600">← Losika register</Link><h1 className="mt-2 text-2xl font-semibold tracking-tight text-forest-950">Losika governance and lineage</h1><p className="mt-1 text-sm text-stone-500">Maintain lineage branches and the recognised leadership record</p></div>
        </div>
      </header>
      <div className="mx-auto max-w-7xl space-y-7 px-5 py-8 sm:px-8">
        {message ? <p role="status" className="rounded-lg border border-stone-200 bg-white px-4 py-3 text-sm text-stone-700">{message}</p> : null}
        {hasError ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">Some governance records could not be loaded. Check database access policies and refresh.</p> : null}

        <section className="grid gap-7 lg:grid-cols-[360px_minmax(0,1fr)]">
          <div className="h-fit rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-forest-950">Add a lineage branch</h2>
            <p className="mt-2 text-sm leading-6 text-stone-500">Branches can be nested to represent recognised lineages or subdivisions. The system does not infer ancestry or impose a clan structure.</p>
            <form action={createLosikaBranch} className="mt-5 space-y-4">
              <div><label htmlFor="branchGroup" className="mb-1.5 block text-sm font-medium text-stone-700">Losika *</label><select id="branchGroup" name="groupId" required className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm"><option value="">Choose group</option>{activeGroups.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}</select></div>
              <div><label htmlFor="parentBranch" className="mb-1.5 block text-sm font-medium text-stone-700">Parent branch</label><select id="parentBranch" name="parentBranchId" className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm"><option value="">Top-level branch</option>{branches.filter((branch) => branch.branch_status === "active").map((branch) => <option key={branch.id} value={branch.id}>{groupById.get(branch.losika_group_id)?.name ?? "Losika"} / {branch.name}</option>)}</select></div>
              <div><label htmlFor="branchName" className="mb-1.5 block text-sm font-medium text-stone-700">Branch name *</label><input id="branchName" name="name" required minLength={2} maxLength={160} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm" /></div>
              <div><label htmlFor="branchType" className="mb-1.5 block text-sm font-medium text-stone-700">Branch type *</label><input id="branchType" name="branchType" required defaultValue="lineage" maxLength={80} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm" placeholder="Lineage, house, subdivision…" /></div>
              <div><label htmlFor="branchCode" className="mb-1.5 block text-sm font-medium text-stone-700">Reference code</label><input id="branchCode" name="branchCode" maxLength={64} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm" /></div>
              <div><label htmlFor="branchDescription" className="mb-1.5 block text-sm font-medium text-stone-700">Description</label><textarea id="branchDescription" name="description" rows={3} maxLength={2000} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm" /></div>
              <button className="w-full rounded-lg bg-forest-950 px-4 py-3 text-sm font-semibold text-white hover:bg-forest-800">Create branch</button>
            </form>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-white shadow-sm">
            <div className="border-b border-stone-100 px-6 py-5"><h2 className="font-semibold text-forest-950">Lineage structure</h2><p className="mt-1 text-sm text-stone-500">{branches.length} branches · latest 2,000</p></div>
            {branches.length === 0 ? <p className="px-6 py-14 text-center text-sm text-stone-500">No lineage branches recorded yet.</p> : <div className="divide-y divide-stone-100">{branches.map((branch) => <article key={branch.id} className="px-6 py-4"><div className="flex flex-col justify-between gap-2 sm:flex-row"><div><p className="text-sm font-semibold text-forest-950">{groupById.get(branch.losika_group_id)?.name ?? "Losika"} / {branch.name}</p><p className="mt-1 text-xs text-stone-500">{branch.branch_type}{branch.parent_branch_id ? ` · Parent: ${branchById.get(branch.parent_branch_id)?.name ?? "Branch"}` : " · Top-level"}{branch.branch_code ? ` · ${branch.branch_code}` : ""}</p>{branch.description ? <p className="mt-2 text-sm text-stone-600">{branch.description}</p> : null}</div><span className="h-fit rounded-full bg-stone-100 px-2.5 py-1 text-xs capitalize text-stone-700">{branch.branch_status}</span></div>{branch.branch_status !== "archived" ? <form action={updateLosikaBranchStatus} className="mt-3 flex gap-2"><input type="hidden" name="branchId" value={branch.id}/>{branch.branch_status === "active" ? <button name="branchStatus" value="inactive" className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold">Make inactive</button> : <button name="branchStatus" value="active" className="rounded-lg border border-emerald-300 px-3 py-2 text-xs font-semibold text-emerald-800">Reactivate</button>}<button name="branchStatus" value="archived" className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold">Archive</button></form> : null}</article>)}</div>}
          </div>
        </section>

        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-forest-950">Record a leadership appointment</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-stone-500">Only a person with an active, verified affiliation to the selected Losika can be appointed. The appointment itself starts unverified and must be reviewed separately.</p>
          {activeGroups.length && verifiedMemberships.length ? <form action={createLosikaLeadershipAppointment} className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div><label htmlFor="appointmentGroup" className="mb-1.5 block text-sm font-medium text-stone-700">Losika *</label><select id="appointmentGroup" name="groupId" required className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm"><option value="">Choose group</option>{activeGroups.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}</select></div>
            <div><label htmlFor="appointmentMember" className="mb-1.5 block text-sm font-medium text-stone-700">Verified member *</label><select id="appointmentMember" name="membershipId" required className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm"><option value="">Choose person</option>{verifiedMemberships.map((membership) => <option key={membership.id} value={membership.id}>{personLabel(membership)} · {groupById.get(membership.losika_group_id)?.name ?? "Losika"}</option>)}</select></div>
            <div><label htmlFor="appointmentBranch" className="mb-1.5 block text-sm font-medium text-stone-700">Branch (optional)</label><select id="appointmentBranch" name="branchId" className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm"><option value="">Group-wide role</option>{branches.filter((branch) => branch.branch_status === "active").map((branch) => <option key={branch.id} value={branch.id}>{groupById.get(branch.losika_group_id)?.name ?? "Losika"} / {branch.name}</option>)}</select></div>
            <div><label htmlFor="roleTitle" className="mb-1.5 block text-sm font-medium text-stone-700">Recognised title *</label><input id="roleTitle" name="roleTitle" required minLength={2} maxLength={120} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm" placeholder="As recognised by the community" /></div>
            <div><label htmlFor="succeedsAppointment" className="mb-1.5 block text-sm font-medium text-stone-700">Predecessor (succession)</label><select id="succeedsAppointment" name="succeedsAppointmentId" className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm"><option value="">No predecessor recorded</option>{appointments.filter((item) => item.appointment_status === "ended").map((item) => <option key={item.id} value={item.id}>{groupById.get(item.losika_group_id)?.name ?? "Losika"} · {personLabel(membershipById.get(item.person_losika_membership_id))} · {item.role_title} · ended {item.ends_at ?? "date unavailable"}</option>)}</select></div>
            <div><label htmlFor="appointmentBasis" className="mb-1.5 block text-sm font-medium text-stone-700">Appointment basis</label><input id="appointmentBasis" name="appointmentBasis" maxLength={500} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm" placeholder="Selection, succession, customary process…" /></div>
            <div><label htmlFor="appointmentStarts" className="mb-1.5 block text-sm font-medium text-stone-700">Effective date *</label><input id="appointmentStarts" name="startsAt" type="date" required className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm" /></div>
            <div className="sm:col-span-2 lg:col-span-3"><label htmlFor="appointmentNotes" className="mb-1.5 block text-sm font-medium text-stone-700">Notes</label><textarea id="appointmentNotes" name="notes" rows={2} maxLength={2000} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm" /></div>
            <div className="sm:col-span-2 lg:col-span-3"><button className="rounded-lg bg-forest-950 px-5 py-3 text-sm font-semibold text-white hover:bg-forest-800">Record appointment</button></div>
          </form> : <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">You need an active Losika and at least one active, verified affiliation before recording leadership.</p>}
        </section>

        <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="border-b border-stone-100 px-6 py-5"><h2 className="font-semibold text-forest-950">Leadership and succession history</h2><p className="mt-1 text-sm text-stone-500">{appointments.length} appointment records · latest 2,000</p></div>
          {appointments.length === 0 ? <p className="px-6 py-14 text-center text-sm text-stone-500">No leadership appointments recorded.</p> : <div className="divide-y divide-stone-100">{appointments.map((appointment) => {
            const membership = membershipById.get(appointment.person_losika_membership_id);
            const verified = Boolean(appointment.verified_at);
            return <article key={appointment.id} className="px-6 py-5"><div className="flex flex-col justify-between gap-3 sm:flex-row"><div><p className="text-sm font-semibold text-forest-950">{personLabel(membership)} <span className="font-normal text-stone-500">·</span> {appointment.role_title}</p><p className="mt-1 text-xs text-stone-500">{groupById.get(appointment.losika_group_id)?.name ?? "Losika"}{appointment.branch_id ? ` · ${branchById.get(appointment.branch_id)?.name ?? "Branch"}` : " · Group-wide"} · From {appointment.starts_at}{appointment.ends_at ? ` to ${appointment.ends_at}` : ""}</p>{appointment.succeeds_appointment_id ? <p className="mt-1 text-xs text-stone-500">Succeeds: {personLabel(membershipById.get(appointments.find((item) => item.id === appointment.succeeds_appointment_id)?.person_losika_membership_id ?? ""))} · {appointments.find((item) => item.id === appointment.succeeds_appointment_id)?.role_title ?? "Previous appointment"}</p> : null}{appointment.appointment_basis ? <p className="mt-1 text-xs text-stone-500">Basis: {appointment.appointment_basis}</p> : null}{appointment.notes ? <p className="mt-2 text-sm text-stone-600">{appointment.notes}</p> : null}</div><div className="flex h-fit flex-wrap gap-2"><span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs capitalize text-stone-700">{appointment.appointment_status}</span><span className={`rounded-full px-2.5 py-1 text-xs ${verified ? "bg-blue-50 text-blue-800" : "bg-amber-50 text-amber-900"}`}>{verified ? "Verified" : "Unverified"}</span></div></div>{appointment.appointment_status !== "ended" ? <div className="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-3">{appointment.appointment_status === "active" && !verified ? <form action={reviewLosikaLeadershipAppointment}><input type="hidden" name="appointmentId" value={appointment.id}/><input type="hidden" name="reviewAction" value="verify"/><button className="rounded-lg bg-forest-950 px-3 py-2 text-xs font-semibold text-white">Verify appointment</button></form> : null}<form action={reviewLosikaLeadershipAppointment}><input type="hidden" name="appointmentId" value={appointment.id}/><input type="hidden" name="reviewAction" value="dispute"/><button className="rounded-lg border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-900">Mark disputed</button></form><form action={reviewLosikaLeadershipAppointment}><input type="hidden" name="appointmentId" value={appointment.id}/><input type="hidden" name="reviewAction" value="end"/><button className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold">End appointment</button></form></div> : null}</article>;
          })}</div>}
        </section>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950"><strong>Governance safeguard:</strong> These records document a community-recognised structure; they do not determine customary law, resolve a succession dispute, or grant platform permissions. Disputed appointments remain recorded but are not presented as verified current leadership.</div>
        <p className="text-xs leading-6 text-stone-500">Only authority administrators can manage these records. Database policies enforce authority scope. Inserts and updates generate audit events. Deletion is disabled for these records and for the Losika group and affiliation registers.</p>
      </div>
    </main>
  );
}
