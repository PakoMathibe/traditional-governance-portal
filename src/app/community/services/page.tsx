import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const services = [
  { title: "Proof of residence", description: "Apply for a residence certificate and follow the authority's review.", href: "/community/services/proof-of-residence", status: "Available", detail: "Requires a verified adult person record and active community membership." },
  { title: "Land and PTO", description: "Submit a land application, provide supporting evidence, respond to information requests and request eligible record changes.", href: "/community/services/land", status: "Available", detail: "Eligibility and available actions depend on your verified records and the relevant land allocation." },
  { title: "Family succession participation", description: "Review and respond to family participation invitations linked to a succession matter.", href: "/community/services/family-participation", status: "Invitation only", detail: "You can respond only when the authority has issued an invitation to your verified account." },
];

export default async function CommunityServicesPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");

  return <main className="min-h-screen bg-[#f7f6f1] text-stone-800">
    <header className="border-b border-stone-200 bg-white"><div className="mx-auto max-w-5xl px-5 py-5 sm:px-8">
      <Link href="/community" className="text-sm font-semibold text-forest-800">← My Makgotla</Link>
      <h1 className="mt-2 text-2xl font-semibold text-forest-950">Community services</h1>
      <p className="mt-1 text-sm text-stone-500">Services currently available through your online account.</p>
    </div></header>
    <div className="mx-auto max-w-5xl space-y-4 px-5 py-8 sm:px-8">
      <div className="rounded-xl border border-stone-200 bg-white p-5"><h2 className="font-semibold text-forest-950">Before you apply</h2><p className="mt-2 text-sm leading-6 text-stone-600">Online applications use your verified community identity. If your person record has not yet been linked and verified by the authority, you may be able to sign in but will not be able to submit every service request.</p></div>
      {services.map((service) => <article key={service.href} className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold text-forest-950">{service.title}</h2><span className="rounded-full bg-cream-100 px-3 py-1 text-xs font-semibold text-stone-700">{service.status}</span></div>
        <p className="mt-2 text-sm leading-6 text-stone-600">{service.description}</p><p className="mt-2 text-xs leading-5 text-stone-500">{service.detail}</p>
        <Link href={service.href} className="mt-4 inline-flex rounded-lg bg-forest-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest-800">Open service</Link>
      </article>)}
      <div className="rounded-xl border border-dashed border-stone-300 p-5"><h2 className="font-semibold text-stone-700">More services</h2><p className="mt-2 text-sm leading-6 text-stone-500">Finance and payments, livestock, initiation, burial and graveyard services, general Lekgotla cases and other authority services are not yet available in this online service centre.</p></div>
      <Link href="/community/applications" className="inline-flex text-sm font-semibold text-forest-800 underline underline-offset-4">View my applications →</Link>
    </div>
  </main>;
}
