import Link from "next/link";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { assignApplicationCaseAction } from "./actions";

type CaseItem = {
  id: string; serviceType: "proof_of_residence" | "land_application" | "community_registration";
  serviceLabel: string; reference: string; applicant: string; description: string;
  status: string; submittedAt: string; href: string;
};
type Assignment = {
  id: string; service_type: CaseItem["serviceType"]; application_id: string;
  assignee_user_id: string; due_date: string | null; assignment_reason: string; assigned_at: string;
};
type Candidate = { userId: string; name: string; title: string };

const field = "w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-800";
const label = "mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-500";
function key(service: string, id: string) { return service + ":" + id; }
function dateLabel(value: string) {
  return new Date(value).toLocaleString("en-ZA", { timeZone: "Africa/Johannesburg", dateStyle: "medium", timeStyle: "short" });
}
function statusClass(value: string) {
  if (["approved", "issued", "completed"].includes(value)) return "bg-emerald-50 text-emerald-800";
  if (["rejected", "cancelled", "withdrawn"].includes(value)) return "bg-rose-50 text-rose-800";
  return "bg-amber-50 text-amber-900";
}

export default async function ApplicationCasesPage({ searchParams }: { searchParams: Promise<{ q?: string; kind?: string; assigned?: string; status?: string }> }) {
  const access = await verifyOfficialAccess();
  if (access.status === "unauthenticated") redirect("/official-access");
  if (access.status !== "authorised" || access.membership.role_code !== "authority_admin") redirect("/official?error=unauthorised");

  const params = await searchParams;
  const q = (params.q ?? "").trim().slice(0, 100);
  const kind = ["all", "proof_of_residence", "land_application", "community_registration"].includes(params.kind ?? "all") ? params.kind ?? "all" : "all";
  const assignedFilter = ["all", "assigned", "unassigned", "overdue"].includes(params.assigned ?? "all") ? params.assigned ?? "all" : "all";
  const admin = createAdminClient();
  const authorityId = access.membership.authority_id;
  const now = new Date().toISOString();
  const [proofR, landR, registrationsR, membershipsR, assignmentsR, eventsR] = await Promise.all([
    admin.schema("makgotla").from("proof_of_residence_applications").select("id,application_number,applicant_person_id,purpose,village_or_area,status,submitted_at").eq("authority_id", authorityId).order("submitted_at", { ascending: false }).limit(1000),
    admin.schema("makgotla").from("land_applications").select("id,application_number,applicant_person_id,application_type,proposed_use,status,submitted_at").eq("authority_id", authorityId).order("submitted_at", { ascending: false }).limit(1000),
    admin.schema("makgotla").from("community_registration_requests").select("id,person_id,status,created_at").eq("authority_id", authorityId).eq("status", "pending").order("created_at", { ascending: false }).limit(500),
    admin.schema("makgotla").from("authority_memberships").select("user_id,role_title,governance_unit_id").eq("authority_id", authorityId).eq("role_code", "governance_official").eq("membership_status", "active").not("governance_unit_id", "is", null).or(`starts_at.is.null,starts_at.lte.${now}`).or(`ends_at.is.null,ends_at.gt.${now}`).limit(500),
    admin.schema("makgotla").from("application_case_assignments").select("id,service_type,application_id,assignee_user_id,due_date,assignment_reason,assigned_at").eq("authority_id", authorityId).eq("assignment_status", "active").order("assigned_at", { ascending: false }).limit(2000),
    admin.schema("makgotla").from("application_case_assignment_events").select("id,service_type,application_id,event_type,previous_assignee_user_id,new_assignee_user_id,reason,actor_user_id,occurred_at").eq("authority_id", authorityId).order("occurred_at", { ascending: false }).limit(3000),
  ]);
  const loadError = Boolean(proofR.error || landR.error || registrationsR.error || membershipsR.error || assignmentsR.error || eventsR.error);
  const personIds = [...new Set([
    ...(proofR.data ?? []).map(x => x.applicant_person_id),
    ...(landR.data ?? []).map(x => x.applicant_person_id),
    ...(registrationsR.data ?? []).map(x => x.person_id).filter((x): x is string => Boolean(x)),
  ])];
  const userIds = [...new Set([...(membershipsR.data ?? []).map(x => x.user_id), ...(eventsR.data ?? []).flatMap(x => [x.actor_user_id, x.previous_assignee_user_id, x.new_assignee_user_id]).filter((x): x is string => Boolean(x))])];
  const [peopleR, profilesR] = await Promise.all([
    personIds.length ? admin.schema("makgotla").from("people").select("id,legal_first_name,legal_surname").eq("authority_id", authorityId).in("id", personIds) : Promise.resolve({ data: [], error: null }),
    userIds.length ? admin.schema("makgotla").from("user_profiles").select("user_id,full_name").in("user_id", userIds) : Promise.resolve({ data: [], error: null }),
  ]);
  const people = new Map((peopleR.data ?? []).map(x => [x.id, [x.legal_first_name, x.legal_surname].filter(Boolean).join(" ")]));
  const profileNames = new Map((profilesR.data ?? []).map(x => [x.user_id, x.full_name]));
  const candidates: Candidate[] = (membershipsR.data ?? []).map(x => ({
    userId: x.user_id,
    name: profileNames.get(x.user_id) ?? "Appointed governance official",
    title: x.role_title ?? "Governance official",
  })).filter((x, i, a) => a.findIndex(y => y.userId === x.userId) === i).sort((a, b) => a.name.localeCompare(b.name));
  const items: CaseItem[] = [
    ...(proofR.data ?? []).map(x => ({ id: x.id, serviceType: "proof_of_residence" as const, serviceLabel: "Proof of residence", reference: x.application_number, applicant: people.get(x.applicant_person_id) ?? "Applicant record unavailable", description: [x.purpose, x.village_or_area].filter(Boolean).join(" · "), status: x.status, submittedAt: x.submitted_at, href: "/official/services/proof-of-residence" })),
    ...(landR.data ?? []).map(x => ({ id: x.id, serviceType: "land_application" as const, serviceLabel: "Land / PTO", reference: x.application_number, applicant: people.get(x.applicant_person_id) ?? "Applicant record unavailable", description: [x.application_type.replaceAll("_", " "), x.proposed_use].filter(Boolean).join(" · "), status: x.status, submittedAt: x.submitted_at, href: `/official/land/applications/${x.id}` })),
    ...(registrationsR.data ?? []).map(x => ({ id: x.id, serviceType: "community_registration" as const, serviceLabel: "Community registration", reference: "Registration review", applicant: x.person_id ? people.get(x.person_id) ?? "Applicant record unavailable" : "Person record not yet linked", description: "New community account awaiting membership review", status: x.status, submittedAt: x.created_at, href: "/official/registrations" })),
  ].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const assignmentMap = new Map((assignmentsR.data ?? []).map(x => [key(x.service_type, x.application_id), x as Assignment]));
  const eventMap = new Map<string, NonNullable<typeof eventsR.data>>();
  for (const event of eventsR.data ?? []) {
    const eventKey = key(event.service_type, event.application_id);
    eventMap.set(eventKey, [...(eventMap.get(eventKey) ?? []), event]);
  }
  const filtered = items.filter(item => {
    const assignment = assignmentMap.get(key(item.serviceType, item.id));
    const overdue = Boolean(assignment?.due_date && assignment.due_date < new Date().toISOString().slice(0, 10));
    return (kind === "all" || item.serviceType === kind)
      && (assignedFilter === "all" || (assignedFilter === "assigned" && assignment) || (assignedFilter === "unassigned" && !assignment) || (assignedFilter === "overdue" && overdue))
      && (!q || [item.reference, item.applicant, item.description, item.serviceLabel].some(v => v.toLowerCase().includes(q.toLowerCase())));
  });
  const assignedCount = items.filter(x => assignmentMap.has(key(x.serviceType, x.id))).length;
  const overdueCount = [...assignmentMap.values()].filter(x => x.due_date && x.due_date < new Date().toISOString().slice(0, 10)).length;
  const messages: Record<string, string> = {
    assigned: "Case assignment saved and recorded in the assignment history.",
    invalid: "Check the selected official, due date and reason, then try again.",
    "ineligible-assignee": "That person does not have an active governance-official appointment in this authority.",
    "case-not-found": "The application could not be found in this authority.",
    "case-closed": "Closed applications and completed registration reviews cannot be assigned.",
    "assignment-conflict": "Another assignment was saved at the same time. Refresh the page and try again.",
    "assignment-failed": "The assignment could not be saved. No success has been assumed; refresh and try again.",
  };

  return <main className="min-h-screen bg-[#f3f5f2] text-stone-800">
    <header className="border-b border-stone-200/80 bg-white">
      <div className="mx-auto max-w-[1480px] px-5 py-6 sm:px-8">
        <Link href="/official/intake" className="text-sm font-semibold text-forest-800">← Application intake</Link>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Authority administration</p><h1 className="mt-2 text-3xl font-semibold tracking-tight text-forest-950 sm:text-4xl">Case management</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-stone-500">Assign applications to appointed governance officials, set ownership deadlines and retain a history of every handover.</p></div>
          <Link href="/official/my-cases" className="rounded-xl bg-forest-950 px-4 py-3 text-sm font-semibold text-white hover:bg-forest-800">View my assigned cases →</Link>
        </div>
      </div>
    </header>
    <div className="mx-auto max-w-[1480px] space-y-6 px-5 py-8 sm:px-8">
      {params.status && messages[params.status] ? <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{messages[params.status]}</p> : null}
      {loadError || peopleR.error || profilesR.error ? <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">Some records could not be loaded. The totals or assignment choices may be incomplete. Refresh to retry before making an assignment.</p> : null}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[["Applications", items.length], ["Assigned", assignedCount], ["Unassigned", items.length - assignedCount], ["Overdue", overdueCount]].map(([title, value]) => <article key={String(title)} className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm"><p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{title}</p><p className="mt-2 text-3xl font-semibold tabular-nums text-forest-950">{value}</p></article>)}
      </section>
      <form method="get" className="grid gap-3 rounded-2xl border border-stone-200/80 bg-white p-5 sm:grid-cols-[1fr_210px_190px_auto] sm:items-end">
        <div><label htmlFor="q" className={label}>Find a case</label><input id="q" name="q" defaultValue={q} maxLength={100} placeholder="Reference, applicant or description" className={field}/></div>
        <div><label htmlFor="kind" className={label}>Service</label><select id="kind" name="kind" defaultValue={kind} className={field}><option value="all">All services</option><option value="proof_of_residence">Proof of residence</option><option value="land_application">Land / PTO</option><option value="community_registration">Community registration</option></select></div>
        <div><label htmlFor="assigned" className={label}>Ownership</label><select id="assigned" name="assigned" defaultValue={assignedFilter} className={field}><option value="all">All cases</option><option value="unassigned">Unassigned</option><option value="assigned">Assigned</option><option value="overdue">Overdue</option></select></div>
        <div className="flex gap-2"><button className="rounded-xl bg-forest-950 px-4 py-2.5 text-sm font-semibold text-white">Filter</button><Link href="/official/cases" className="rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700">Clear</Link></div>
      </form>
      <section className="space-y-4">
        {filtered.length === 0 ? <div className="rounded-2xl border border-stone-200 bg-white px-6 py-14 text-center"><h2 className="font-semibold text-forest-950">No cases match these filters</h2><p className="mt-2 text-sm text-stone-500">Try another service or ownership filter.</p></div> : filtered.map(item => {
          const assignment = assignmentMap.get(key(item.serviceType, item.id));
          const assignedName = assignment ? profileNames.get(assignment.assignee_user_id) ?? "Appointed official" : null;
          const overdue = Boolean(assignment?.due_date && assignment.due_date < new Date().toISOString().slice(0, 10));
          return <article key={key(item.serviceType, item.id)} className="overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-sm">
            <div className="flex flex-col gap-4 p-5 lg:flex-row lg:items-start lg:justify-between lg:p-6">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><span className="rounded-lg bg-stone-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-stone-600">{item.serviceLabel}</span><span className={"rounded-full px-3 py-1 text-xs font-semibold capitalize " + statusClass(item.status)}>{item.status.replaceAll("_", " ")}</span>{overdue ? <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-800">Overdue</span> : null}</div>
                <h2 className="mt-3 text-lg font-semibold text-forest-950">{item.reference}</h2><p className="mt-1 text-sm font-medium text-stone-800">{item.applicant}</p><p className="mt-1 text-sm text-stone-500">{item.description}</p><p className="mt-3 text-xs text-stone-400">Received {dateLabel(item.submittedAt)}</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                  <span className="text-stone-600">Owner: <strong className="text-stone-900">{assignedName ?? "Unassigned"}</strong></span>
                  <span className="text-stone-600">Due: <strong className={overdue ? "text-rose-700" : "text-stone-900"}>{assignment?.due_date ?? "No deadline"}</strong></span>
                  <Link href={item.href} className="font-semibold text-forest-800 hover:underline">Open service record ↗</Link>
                </div>
                {(eventMap.get(key(item.serviceType, item.id)) ?? []).length > 0 ? <details className="mt-4 rounded-xl border border-stone-200 bg-stone-50/70 p-3"><summary className="cursor-pointer text-xs font-semibold text-stone-700">Assignment history ({(eventMap.get(key(item.serviceType, item.id)) ?? []).length})</summary><ol className="mt-3 space-y-3">{(eventMap.get(key(item.serviceType, item.id)) ?? []).map(event => <li key={event.id} className="border-l-2 border-emerald-700 pl-3"><p className="text-xs font-semibold capitalize text-stone-800">{event.event_type.replaceAll("_", " ")}</p><p className="mt-1 text-xs text-stone-500">{dateLabel(event.occurred_at)} · By {profileNames.get(event.actor_user_id) ?? "Authority administrator"}</p><p className="mt-1 text-xs text-stone-600">{event.previous_assignee_user_id ? (profileNames.get(event.previous_assignee_user_id) ?? "Previous official") + " → " : ""}{event.new_assignee_user_id ? profileNames.get(event.new_assignee_user_id) ?? "Appointed official" : "Unassigned"}</p><p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-stone-600">{event.reason}</p></li>)}</ol></details> : null}
              </div>
              <div className="w-full rounded-xl border border-stone-200 bg-stone-50/80 p-4 lg:max-w-[390px]">
                <div className="flex items-center justify-between gap-2"><h3 className="text-sm font-semibold text-forest-950">{assignment ? "Reassign case" : "Assign case"}</h3><span className="text-[11px] font-medium uppercase tracking-wide text-stone-400">{assignment ? "Ownership active" : "Needs an owner"}</span></div>
                {candidates.length === 0 ? <p className="mt-3 text-sm leading-6 text-amber-900">No active governance officials are available for assignment in this authority. Complete an official appointment first.</p> : <form action={assignApplicationCaseAction} className="mt-4 space-y-3">
                  <input type="hidden" name="serviceType" value={item.serviceType}/><input type="hidden" name="applicationId" value={item.id}/>
                  <div><label className={label}>Appointed official</label><select name="assigneeUserId" required defaultValue={assignment?.assignee_user_id ?? ""} className={field}><option value="" disabled>Select an official</option>{candidates.map(c => <option key={c.userId} value={c.userId}>{c.name} · {c.title}</option>)}</select></div>
                  <div><label className={label}>Ownership due date</label><input type="date" name="dueDate" defaultValue={assignment?.due_date ?? ""} className={field}/></div>
                  <div><label className={label}>Reason / instructions</label><textarea name="reason" required minLength={3} maxLength={1000} rows={2} defaultValue="" placeholder={assignment ? "Explain the handover or revised deadline." : "Explain why this official is receiving the case."} className={field}/></div>
                  <button className="w-full rounded-xl bg-forest-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-800">{assignment ? "Save reassignment" : "Assign case"}</button>
                </form>}
              </div>
            </div>
          </article>;
        })}
      </section>
      <p className="text-xs leading-6 text-stone-500">This milestone manages case ownership separately from service review and decision fields. Assignment does not approve, reject or otherwise change an application. The current list includes the latest 1,000 proof-of-residence, 1,000 land/PTO and 500 pending registration records.</p>
    </div>
  </main>;
}
