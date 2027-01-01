import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

const date=(s:string)=>new Date(s).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg",dateStyle:"medium",timeStyle:"short"});
type Recipient={person_id:string};
type Event={person_id:string;event_type:string;publication_document_id:string|null;created_at:string};
export default async function Distribution({searchParams}:{searchParams:Promise<{edition?:string}>}){
 const access=await verifyOfficialAccess();
 if(access.status==="unauthenticated")redirect("/official-access");
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official?error=unauthorised");
 const db=await createClient(),authority=access.membership.authority_id,q=await searchParams;
 const {data:editions,error}=await db.schema("makgotla").from("governance_meeting_pack_publications").select("id,meeting_id,meeting_title,publication_number,published_at").eq("authority_id",authority).order("published_at",{ascending:false}).limit(200);
 const selected=editions?.find(e=>e.id===q.edition)??editions?.[0];
 const empty={data:[],error:null};
 const [rec,ack,docs,life]=selected?await Promise.all([
 db.schema("makgotla").from("governance_meeting_pack_publication_recipients").select("person_id").eq("authority_id",authority).eq("publication_id",selected.id),
 db.schema("makgotla").from("governance_meeting_pack_acknowledgement_events").select("person_id,event_type,publication_document_id,created_at").eq("authority_id",authority).eq("publication_id",selected.id).order("created_at",{ascending:false}),
 db.schema("makgotla").from("governance_meeting_pack_publication_documents").select("id").eq("authority_id",authority).eq("publication_id",selected.id).eq("acknowledgement_required",true),
 db.schema("makgotla").from("governance_meeting_pack_publication_events").select("event_type,created_at").eq("authority_id",authority).eq("publication_id",selected.id).order("created_at",{ascending:false})
 ]):[empty,empty,empty,empty];
 const recipients=(rec.data??[]) as Recipient[],events=(ack.data??[]) as Event[];
 const required=new Set((docs.data??[]).map(d=>d.id));
 const rows=[...new Set(recipients.map(r=>r.person_id))].map(person=>{
 const own=events.filter(e=>e.person_id===person);
 const receipt=own.find(e=>e.event_type==="receipt_acknowledged");
 const opened=own.find(e=>e.event_type==="pack_opened");
 const papers=new Set(own.filter(e=>e.event_type==="document_acknowledged"&&e.publication_document_id&&required.has(e.publication_document_id)).map(e=>e.publication_document_id));
 return {person,receipt,opened,papers:papers.size};
 });
 const receiptCount=rows.filter(r=>r.receipt).length,openedCount=rows.filter(r=>r.opened).length;
 const complete=rows.filter(r=>r.receipt&&r.papers===required.size).length;
 const failed=Boolean(error||rec.error||ack.error||docs.error||life.error);
 const stats=[["Snapshot invitees",rows.length],["Opened pack",openedCount],["Receipt acknowledged",receiptCount],["All acknowledgements complete",complete]];
 return <main className="min-h-screen bg-[#f7f6f1] text-stone-800"><header className="border-b bg-white"><div className="mx-auto max-w-5xl px-5 py-5"><Link href="/official/meetings/pack" className="text-sm font-semibold text-forest-800">← Meeting pack workspace</Link><p className="mt-3 text-xs font-semibold uppercase tracking-wide text-gold-700">Governance administration</p><h1 className="mt-1 text-2xl font-semibold text-forest-950">Pack distribution tracker</h1><p className="mt-1 text-sm text-stone-600">Review edition recipients and recorded acknowledgement progress.</p></div></header>
 <div className="mx-auto max-w-5xl space-y-5 px-5 py-6">
 {failed&&<p role="alert" className="rounded-xl border bg-white p-4 text-sm text-rose-800">Some distribution information could not be loaded. Refresh before relying on these totals.</p>}
 <Link href="/official/meetings/pack/distribution/escalation/register" className="inline-block text-sm font-semibold text-forest-800 underline">Escalation case register →</Link>
 <form className="rounded-xl border bg-white p-5" method="get"><label className="block text-sm font-semibold">Published edition<select name="edition" defaultValue={selected?.id??""} className="mt-2 w-full rounded-lg border bg-white p-2"><option value="" disabled>Choose an edition</option>{editions?.map(e=><option key={e.id} value={e.id}>{e.meeting_title} · Edition {e.publication_number} · {date(e.published_at)}</option>)}</select></label><button className="mt-3 rounded-lg bg-forest-950 px-4 py-2 text-sm font-semibold text-white">View distribution</button></form>
 {!selected?<p className="rounded-xl bg-white p-5">No published editions available.</p>:<>
 <section className="rounded-xl border bg-white p-5"><Link className="mr-4 mb-3 inline-block text-sm font-semibold underline" href={"/official/meetings/pack/distribution/escalation?edition="+encodeURIComponent(selected.id)}>Manage escalations →</Link><Link className="mr-4 mb-3 inline-block text-sm font-semibold underline" href={"/official/meetings/pack/distribution/follow-up?edition="+encodeURIComponent(selected.id)}>Manage follow-ups →</Link><Link className="mb-3 inline-block text-sm font-semibold underline" href={"/official/meetings/pack/distribution/report?edition="+encodeURIComponent(selected.id)}>Open report and CSV export →</Link><h2 className="text-xl font-semibold text-forest-950">{selected.meeting_title} · Edition {selected.publication_number}</h2><p className="mt-1 text-sm text-stone-500">Published {date(selected.published_at)} SAST · {(life.data??[]).map(e=>e.event_type.replaceAll("_"," ")).join(" · ")||"No lifecycle changes recorded"}</p>
 <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{stats.map(([label,value])=><div key={label} className="rounded-lg bg-stone-50 p-3"><p className="text-xs text-stone-600">{label}</p><p className="mt-1 text-2xl font-semibold text-forest-950">{value}</p></div>)}</div>
 <p className="mt-3 text-sm text-stone-600">{rows.length-complete} invitees have outstanding acknowledgements. {required.size} papers require acknowledgement per recipient.</p></section>
 <section className="rounded-xl border bg-white p-5"><h2 className="text-lg font-semibold text-forest-950">Recipient register</h2><p className="mt-1 text-sm text-stone-600">Opens are not proof of receipt. Notification delivery and external delivery receipts are not tracked here.</p>
 {rows.length===0&&<p className="mt-3 text-sm">No recipients in this edition.</p>}
 {rows.map(r=><article key={r.person} className="mt-3 rounded-lg border p-3"><p className="font-semibold">Recipient {r.person.slice(0,8)}</p><div className="mt-1 grid gap-1 text-sm text-stone-600 sm:grid-cols-3"><span>{r.opened?"Last opened "+date(r.opened.created_at):"No recorded open"}</span><span>{r.receipt?"Receipt acknowledged "+date(r.receipt.created_at):"Receipt outstanding"}</span><span>{r.papers}/{required.size} required papers acknowledged</span></div></article>)}</section></>}
 </div></main>;
}
