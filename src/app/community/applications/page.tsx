import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type SelfLink = { authority_id: string; person_id: string };
type Proof = { id: string; authority_id: string; applicant_person_id: string; application_number: string; status: string; submitted_at: string; purpose: string; certificate_number: string | null; issued_at: string | null };
type Land = { id: string; authority_id: string; applicant_person_id: string; application_number: string; application_type: string; proposed_use: string; status: string; submitted_at: string };
type Item = { id: string; authorityId: string; reference: string; category: string; description: string; status: string; submittedAt: string; href: string; certificate?: string | null; issuedAt?: string | null };
type Item = { id: string; authorityId: string; reference: string; category: string; description: string; status: string; submittedAt: string; href: string; certificate?: string | null; issuedAt?: string | null };

function dateLabel(value: string) {
  return new Date(value).toLocaleString("en-ZA", { timeZone: "Africa/Johannesburg", dateStyle: "medium", timeStyle: "short" });
}
function statusClass(status: string) {
  if (["issued", "approved", "allocated", "accepted", "completed"].includes(status)) return "bg-emerald-50 text-emerald-800";
  if (["rejected", "withdrawn", "cancelled"].includes(status)) return "bg-red-50 text-red-800";
  if (["awaiting_information", "pending_information"].includes(status)) return "bg-amber-50 text-amber-900";
  return "bg-stone-100 text-stone-700";
}

export default async function CommunityApplicationsPage() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const { data: linkData, error: linkError } = await supabase.schema("makgotla").from("person_account_links")
    .select("authority_id,person_id").eq("user_id", user.id).eq("link_type", "self").eq("verification_status", "verified").limit(100);
  const links = (linkData ?? []) as SelfLink[];
  const personIds = [...new Set(links.map((link) => link.person_id))];
  const linkPairs = new Set(links.map((link) => link.authority_id + ":" + link.person_id));
  let items: Item[] = [];
  let loadError = Boolean(linkError);

  if (personIds.length) {
    const [proofResult, landResult] = await Promise.all([
      supabase.schema("makgotla").from("proof_of_residence_applications")
        .select("id,authority_id,applicant_person_id,application_number,status,submitted_at,purpose,certificate_number,issued_at")
        .in("applicant_person_id", personIds).order("submitted_at", { ascending: false }).limit(250),
      supabase.schema("makgotla").from("land_applications")
        .select("id,authority_id,applicant_person_id,application_number,application_type,proposed_use,status,submitted_at")
        .in("applicant_person_id", personIds).order("submitted_at", { ascending: false }).limit(250),
    ]);
    loadError = loadError || Boolean(proofResult.error || landResult.error);
    const proof = (proofResult.data ?? []) as Proof[];
    const land = (landResult.data ?? []) as Land[];
    items = [
      ...proof.filter((item) => linkPairs.has(item.authority_id + ":" + item.applicant_person_id)).map((item) => ({
        id: item.id, authorityId: item.authority_id, reference: item.application_number, category: "Proof of residence",
        description: item.purpose, status: item.status, submittedAt: item.submitted_at,
        href: "/community/services/proof-of-residence", certificate: item.certificate_number, issuedAt: item.issued_at,
      })),
      ...land.filter((item) => linkPairs.has(item.authority_id + ":" + item.applicant_person_id)).map((item) => ({
        id: item.id, authorityId: item.authority_id, reference: item.application_number, category: "Land / PTO",
        description: [item.application_type, item.proposed_use].filter(Boolean).join(" · "), status: item.status,
        submittedAt: item.submitted_at, href: "/community/services/land",
      })),
    ].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  }

  return <main className="min-h-screen bg-[#f7f6f1] text-stone-800">
    <header className="border-b border-stone-200 bg-white"><div className="mx-auto max-w-5xl px-5 py-5 sm:px-8">
      <Link href="/community" className="text-sm font-semibold text-forest-800">← My Makgotla</Link>
      <h1 className="mt-2 text-2xl font-semibold text-forest-950">My applications</h1>
      <p className="mt-1 text-sm text-stone-500">A combined view of your proof-of-residence and land / PTO applications.</p>
    </div></header>
    <div className="mx-auto max-w-5xl space-y-4 px-5 py-8 sm:px-8">
      {loadError ? <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Some application information could not be loaded. Refresh the page or contact your authority if the problem continues.</p> : null}
      {personIds.length === 0 ? <section className="rounded-2xl border border-stone-200 bg-white p-6"><h2 className="font-semibold text-forest-950">No verified community identity is linked yet</h2><p className="mt-2 text-sm leading-6 text-stone-600">Applications are associated with a verified person record. Ask your traditional authority to verify the person-to-account link before using online member services.</p></section>
      : items.length === 0 ? <section className="rounded-2xl border border-stone-200 bg-white p-6"><h2 className="font-semibold text-forest-950">No applications found</h2><p className="mt-2 text-sm text-stone-600">There are no proof-of-residence or land / PTO applications linked to your verified person records.</p><Link href="/community/services" className="mt-4 inline-flex rounded-lg bg-forest-950 px-4 py-2.5 text-sm font-semibold text-white">Browse community services</Link></section>
      : <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
        <div className="divide-y divide-stone-100">{items.map((item) => <article key={item.category + item.id} className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{item.category}</p><h2 className="mt-1 font-semibold text-forest-950">{item.reference}</h2><p className="mt-1 text-sm text-stone-600">{item.description}</p><p className="mt-2 text-xs text-stone-500">Submitted {dateLabel(item.submittedAt)}</p></div><span className={"rounded-full px-3 py-1 text-xs font-semibold capitalize " + statusClass(item.status)}>{item.status.replaceAll("_", " ")}</span></div>
          {item.certificate ? <p className="mt-3 text-sm text-emerald-800">Certificate: {item.certificate}{item.issuedAt ? " · Issued " + dateLabel(item.issuedAt) : ""}</p> : null}
          <Link href={item.href} className="mt-3 inline-flex text-sm font-semibold text-forest-800 underline underline-offset-4">Open service and review details →</Link>
        </article>)}</div>
      </section>}
      <Link href="/community/services" className="inline-flex text-sm font-semibold text-forest-800 underline underline-offset-4">Browse community services →</Link>
    </div>
  </main>;
}
