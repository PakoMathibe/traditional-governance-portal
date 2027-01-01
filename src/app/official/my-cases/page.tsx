import Link from "next/link";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

type Assignment = { id: string; service_type: string; application_id: string; due_date: string | null; assignment_reason: string; assigned_at: string };
function dateLabel(value: string) { return new Date(value).toLocaleString("en-ZA", { timeZone: "Africa/Johannesburg", dateStyle: "medium", timeStyle: "short" }); }
export default async function MyAssignedCasesPage() {
  const access = await verifyOfficialAccess();
  if (access.status === "unauthenticated") redirect("/official-access");
  if (access.status !== "authorised" || access.membership.role_code !== "governance_official") redirect("/official?error=unauthorised");
  const admin = createAdminClient();
  const authorityId = access.membership.authority_id;
  const { data, error } = await admin.schema("makgotla").from("application_case_assignments")
    .select("id,service_type,application_id,due_date,assignment_reason,assigned_at")
    .eq("authority_id", authorityId).eq("assignee_user_id", access.user.id)
    .eq("assignment_status", "active").order("due_date", { ascending: true, nullsFirst: false }).limit(500);
  const assignments = (data ?? []) as Assignment[];
  const groups = {
    proof: assignments.filter(x => x.service_type === "proof_of_residence"),
    land: assignments.filter(x => x.service_type === "land_application"),
    registration: assignments.filter(x => x.service_type === "community_registration"),
  };
  const [proofR, landR, registrationR] = await Promise.all([
    groups.proof.length ? admin.schema("makgotla").from("proof_of_residence_applications").select("id,application_number,purpose,village_or_area,status,submitted_at").eq("authority_id", authorityId).in("id", groups.proof.map(x => x.application_id)) : Promise.resolve({ data: [], error: null }),
    groups.land.length ? admin.schema("makgotla").from("land_applications").select("id,application_number,application_type,proposed_use,status,submitted_at").eq("authority_id", authorityId).in("id", groups.land.map(x => x.application_id)) : Promise.resolve({ data: [], error: null }),
    groups.registration.length ? admin.schema("makgotla").from("community_registration_requests").select("id,status,created_at").eq("authority_id", authorityId).in("id", groups.registration.map(x => x.application_id)) : Promise.resolve({ data: [], error: null }),
  ]);
  const rows = [
    ...(proofR.data ?? []).map(x => ({ id: x.id, type: "Proof of residence", reference: x.application_number, summary: [x.purpose, x.village_or_area].filter(Boolean).join(" · "), status: x.status, received: x.submitted_at, href: "/official/services/proof-of-residence", assignment: groups.proof.find(a => a.application_id === x.id)! })),
    ...(landR.data ?? []).map(x => ({ id: x.id, type: "Land / PTO", reference: x.application_number, summary: [x.application_type.replaceAll("_", " "), x.proposed_use].filter(Boolean).join(" · "), status: x.status, received: x.submitted_at, href: `/official/land/applications/${x.id}`, assignment: groups.land.find(a => a.application_id === x.id)! })),
    ...(registrationR.data ?? []).map(x => ({ id: x.id, type: "Community registration", reference: "Registration review", summary: "New community account awaiting membership review", status: x.status, received: x.created_at, href: "/official/registrations", assignment: groups.registration.find(a => a.application_id === x.id)! })),
  ].sort((a, b) => (a.assignment.due_date ?? "9999-12-31").localeCompare(b.assignment.due_date ?? "9999-12-31"));
  const today = new Date().toISOString().slice(0, 10);
  const overdue = rows.filter(x => x.assignment.due_date && x.assignment.due_date < today).length;
  const closed = ["approved", "issued", "rejected", "withdrawn", "cancelled", "completed"];
  return <main className="min-h-screen bg-[#f3f5f2] text-stone-800">
    <header className="border-b border-stone-200 bg-white"><div className="mx-auto max-w-5xl px-5 py-6"><Link href="/official" className="text-sm font-semibold text-forest-800">← Official workspace</Link><p className="mt-4 text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Governance official</p><h1 className="mt-2 text-3xl font-semibold tracking-tight text-forest-950">My assigned cases</h1><p className="mt-2 text-sm text-stone-500">Applications currently assigned to your active official account.</p></div></header>
    <div className="mx-auto max-w-5xl space-y-6 px-5 py-8">
      {error || proofR.error || landR.error || registrationR.error ? <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">Some assigned case details could not be loaded. Refresh to retry.</p> : null}
      <section className="grid grid-cols-3 gap-3"><article className="rounded-2xl border bg-white p-4"><p className="text-xs text-stone-500">Assigned to me</p><p className="mt-2 text-2xl font-semibold text-forest-950">{rows.length}</p></article><article className="rounded-2xl border bg-white p-4"><p className="text-xs text-stone-500">Overdue</p><p className="mt-2 text-2xl font-semibold text-rose-700">{overdue}</p></article><article className="rounded-2xl border bg-white p-4"><p className="text-xs text-stone-500">Closed at source</p><p className="mt-2 text-2xl font-semibold text-stone-700">{rows.filter(x => closed.includes(x.status)).length}</p></article></section>
      {rows.length === 0 ? <section className="rounded-2xl border border-stone-200 bg-white p-8 text-center"><h2 className="font-semibold text-forest-950">No applications assigned yet</h2><p className="mt-2 text-sm leading-6 text-stone-500">When an authority administrator assigns an application to your official account, it will appear here.</p></section> : rows.map(item => {
        const isOverdue = Boolean(item.assignment.due_date && item.assignment.due_date < today && !closed.includes(item.status));
        return <article key={item.id} className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><span className="rounded-lg bg-stone-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-stone-600">{item.type}</span><h2 className="mt-3 text-lg font-semibold text-forest-950">{item.reference}</h2><p className="mt-1 text-sm text-stone-700">{item.summary}</p><p className="mt-2 text-xs text-stone-400">Received {dateLabel(item.received)} · Assigned {dateLabel(item.assignment.assigned_at)}</p></div><span className={"rounded-full px-3 py-1 text-xs font-semibold " + (isOverdue ? "bg-rose-50 text-rose-800" : "bg-stone-100 text-stone-700")}>{isOverdue ? "Overdue" : item.status.replaceAll("_", " ")}</span></div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-4"><div><p className="text-xs text-stone-500">Ownership deadline</p><p className="mt-1 text-sm font-semibold text-stone-900">{item.assignment.due_date ?? "No deadline set"}</p><p className="mt-2 max-w-xl text-sm text-stone-600">{item.assignment.assignment_reason}</p></div><Link href={item.href} className="rounded-xl bg-forest-950 px-4 py-2.5 text-sm font-semibold text-white">Open application →</Link></div>
        </article>;
      })}
      <p className="text-xs leading-6 text-stone-500">This queue shows current case ownership only. It does not replace the existing service-specific review and decision workflows. Assignment history and reassignment remain visible to authority administrators in Case Management.</p>
    </div>
  </main>;
}
