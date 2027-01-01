import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

type Person = { id: string; legal_first_name: string; legal_surname: string; person_number: string | null };
type Proof = { id: string; applicant_person_id: string; application_number: string; purpose: string; status: string; submitted_at: string; village_or_area: string };
type Land = { id: string; applicant_person_id: string; application_number: string; application_type: string; proposed_use: string; status: string; submitted_at: string };
type Registration = { id: string; person_id: string | null; created_at: string; status: string };
type QueueItem = { id: string; reference: string; kind: "registration" | "proof" | "land"; applicant: string; description: string; status: string; submittedAt: string; href: string };

const statuses = ["all", "submitted", "under_review", "awaiting_information", "information_submitted", "approved", "issued", "rejected", "pending"];
const kinds = ["all", "registration", "proof", "land"];

function dateLabel(value: string) {
  return new Date(value).toLocaleString("en-ZA", { timeZone: "Africa/Johannesburg", dateStyle: "medium", timeStyle: "short" });
}
function statusClass(status: string) {
  if (["approved", "issued", "allocated", "completed"].includes(status)) return "bg-emerald-50 text-emerald-800";
  if (["rejected", "withdrawn", "cancelled"].includes(status)) return "bg-red-50 text-red-800";
  if (["pending", "submitted", "under_review", "awaiting_information", "information_submitted"].includes(status)) return "bg-amber-50 text-amber-900";
  return "bg-stone-100 text-stone-700";
}

export default async function OfficialIntakePage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; kind?: string; page?: string }> }) {
  const access = await verifyOfficialAccess();
  if (access.status === "unauthenticated") redirect("/official-access");
  if (access.status !== "authorised" || access.membership.role_code !== "authority_admin") redirect("/official?error=unauthorised");

  const params = await searchParams;
  const query = (params.q ?? "").trim().slice(0, 100);
  const status = statuses.includes(params.status ?? "all") ? params.status ?? "all" : "all";
  const kind = kinds.includes(params.kind ?? "all") ? params.kind ?? "all" : "all";
  const requestedPage = Number.parseInt(params.page ?? "1", 10);
  const pageSize = 25;
  const db = await createClient();
  const admin = createAdminClient();
  const authorityId = access.membership.authority_id;

  const [proofResult, landResult, registrationResult, peopleResult] = await Promise.all([
    db.schema("makgotla").from("proof_of_residence_applications")
      .select("id,applicant_person_id,application_number,purpose,status,submitted_at,village_or_area")
      .eq("authority_id", authorityId).order("submitted_at", { ascending: false }).limit(1000),
    db.schema("makgotla").from("land_applications")
      .select("id,applicant_person_id,application_number,application_type,proposed_use,status,submitted_at")
      .eq("authority_id", authorityId).order("submitted_at", { ascending: false }).limit(1000),
    admin.schema("makgotla").from("community_registration_requests")
      .select("id,person_id,created_at,status").eq("authority_id", authorityId)
      .eq("status", "pending").order("created_at", { ascending: false }).limit(250),
    db.schema("makgotla").from("people")
      .select("id,legal_first_name,legal_surname,person_number").eq("authority_id", authorityId).limit(5000),
  ]);

  const people = (peopleResult.data ?? []) as Person[];
  const personName = (id: string | null) => {
    if (!id) return "Person record not yet linked";
    const person = people.find((entry) => entry.id === id);
    return person ? [person.legal_first_name, person.legal_surname].join(" ") : "Applicant record unavailable";
  };
  const items: QueueItem[] = [
    ...((proofResult.data ?? []) as Proof[]).map((entry) => ({
      id: entry.id, reference: entry.application_number, kind: "proof" as const,
      applicant: personName(entry.applicant_person_id), description: [entry.purpose, entry.village_or_area].filter(Boolean).join(" · "),
      status: entry.status, submittedAt: entry.submitted_at, href: "/official/services/proof-of-residence",
    })),
    ...((landResult.data ?? []) as Land[]).map((entry) => ({
      id: entry.id, reference: entry.application_number, kind: "land" as const,
      applicant: personName(entry.applicant_person_id), description: [entry.application_type, entry.proposed_use].filter(Boolean).join(" · "),
      status: entry.status, submittedAt: entry.submitted_at, href: `/official/land/applications/${entry.id}`,
    })),
    ...((registrationResult.data ?? []) as Registration[]).map((entry) => ({
      id: entry.id, reference: "Registration review", kind: "registration" as const,
      applicant: personName(entry.person_id), description: "New community account awaiting membership review",
      status: entry.status, submittedAt: entry.created_at, href: "/official/registrations",
    })),
  ].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));

  const loadError = Boolean(proofResult.error || landResult.error || registrationResult.error || peopleResult.error);
  const filtered = items.filter((item) => (kind === "all" || item.kind === kind)
    && (status === "all" || item.status === status)
    && (!query || [item.reference, item.applicant, item.description, item.kind].some((value) => value.toLowerCase().includes(query.toLowerCase()))));
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Number.isFinite(requestedPage) ? Math.min(Math.max(1, requestedPage), totalPages) : 1;
  const pageItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const counts = {
    total: items.length,
    pending: items.filter((item) => ["pending", "submitted", "under_review", "awaiting_information", "information_submitted"].includes(item.status)).length,
    proof: items.filter((item) => item.kind === "proof").length,
    land: items.filter((item) => item.kind === "land").length,
    registration: items.filter((item) => item.kind === "registration").length,
  };

  return <main className="min-h-screen bg-[#f3f5f2] text-stone-800">
    <header className="border-b border-stone-200/80 bg-white/95 shadow-[0_8px_30px_-28px_rgba(15,23,42,0.35)] backdrop-blur">
      <div className="mx-auto max-w-[1440px] px-5 py-6 sm:px-8">
        <Link href="/official" className="text-sm font-semibold text-forest-800">← Governance workspace</Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">Authority administration</p><h1 className="mt-2 text-3xl font-semibold tracking-tight text-forest-950 sm:text-4xl">Application intake</h1><p className="mt-2 text-sm text-stone-500">One workspace for new community registrations, residence certificates and land/PTO applications.</p></div>
          <div className="flex flex-wrap gap-2"><Link href="/official/cases" className="rounded-lg bg-forest-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest-800">Manage case assignments</Link><Link href="/official/registrations" className="rounded-lg border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50">Review registrations</Link></div>
        </div>
      </div>
    </header>
    <div className="mx-auto max-w-[1440px] space-y-8 px-5 py-8 sm:px-8">
      {loadError ? <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Some intake records could not be loaded. The totals and list may be incomplete. Refresh the page; if the problem continues, contact the system administrator.</p> : null}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {[["All records", counts.total], ["Awaiting action", counts.pending], ["Registrations", counts.registration], ["Proof of residence", counts.proof], ["Land / PTO", counts.land]].map(([label, value]) => <article key={String(label)} className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-[0_12px_32px_-28px_rgba(15,23,42,0.4)] transition hover:-translate-y-0.5 hover:shadow-md"><p className="text-xs font-semibold uppercase tracking-[0.12em] text-stone-500">{label}</p><p className="mt-2 text-3xl font-semibold tabular-nums text-forest-950">{value}</p></article>)}
      </section>
      <form method="get" className="grid gap-4 rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm sm:grid-cols-[1fr_180px_190px_auto] sm:items-end">
        <div><label htmlFor="q" className="mb-1.5 block text-sm font-medium text-stone-700">Search applications</label><input id="q" name="q" defaultValue={query} maxLength={100} placeholder="Reference, applicant or description" className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm"/></div>
        <div><label htmlFor="kind" className="mb-1.5 block text-sm font-medium text-stone-700">Application type</label><select id="kind" name="kind" defaultValue={kind} className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm"><option value="all">All types</option><option value="registration">Registration</option><option value="proof">Proof of residence</option><option value="land">Land / PTO</option></select></div>
        <div><label htmlFor="status" className="mb-1.5 block text-sm font-medium text-stone-700">Status</label><select id="status" name="status" defaultValue={status} className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm">{statuses.map((value) => <option key={value} value={value}>{value === "all" ? "All statuses" : value.replaceAll("_", " ")}</option>)}</select></div>
        <div className="flex gap-2"><button className="rounded-lg bg-forest-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest-800">Apply</button><Link href="/official/intake" className="rounded-lg border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700">Clear</Link></div>
      </form>
      <section className="overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-[0_16px_40px_-32px_rgba(15,23,42,0.45)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 px-5 py-4"><h2 className="font-semibold text-forest-950">Intake records</h2><p className="text-xs text-stone-500">{filtered.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, filtered.length)} of {filtered.length} matching · {items.length} loaded</p></div>
        {filtered.length === 0 ? <div className="px-6 py-14 text-center"><h3 className="font-semibold text-forest-950">No matching applications</h3><p className="mt-2 text-sm text-stone-500">Try another search or clear the filters.</p></div> :
          <div className="divide-y divide-stone-100">{pageItems.map((item) => <article key={item.kind + item.id} className="flex flex-col gap-4 px-5 py-5 transition-colors hover:bg-stone-50/80 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="rounded-md bg-stone-100 px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-stone-600">{item.kind === "proof" ? "Proof of residence" : item.kind === "land" ? "Land / PTO" : "Registration"}</span><span className={"rounded-full px-2.5 py-1 text-xs font-semibold capitalize " + statusClass(item.status)}>{item.status.replaceAll("_", " ")}</span></div><h3 className="mt-2 font-semibold text-forest-950">{item.reference}</h3><p className="mt-1 text-sm text-stone-700">{item.applicant}</p><p className="mt-1 text-sm text-stone-500">{item.description}</p><p className="mt-2 text-xs text-stone-400">Received {dateLabel(item.submittedAt)}</p></div>
            <Link href={item.href} className="inline-flex w-fit shrink-0 rounded-lg border border-stone-300 px-4 py-2.5 text-sm font-semibold text-forest-900 hover:bg-stone-50">Open case <span aria-hidden="true" className="ml-2">→</span></Link>
          </article>)}</div>}
      </section>
      {filtered.length > pageSize ? <nav aria-label="Application intake pages" className="flex items-center justify-between rounded-xl border border-stone-200 bg-white px-5 py-4"><p className="text-sm text-stone-600">Page {currentPage} of {totalPages}</p><div className="flex gap-2">{currentPage > 1 ? <Link href={`/official/intake?q=${encodeURIComponent(query)}&kind=${kind}&status=${status}&page=${currentPage - 1}`} className="rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold text-stone-700">Previous</Link> : null}{currentPage < totalPages ? <Link href={`/official/intake?q=${encodeURIComponent(query)}&kind=${kind}&status=${status}&page=${currentPage + 1}`} className="rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold text-stone-700">Next</Link> : null}</div></nav> : null}
      <p className="text-xs leading-5 text-stone-500">This is an authority-scoped intake overview, not a new approval engine. Processing, decisions, document review and allocation remain in each service&apos;s existing workflow. Records are limited to the latest 1,000 proof-of-residence and land applications and 250 pending registrations.</p>
    </div>
  </main>;
}
