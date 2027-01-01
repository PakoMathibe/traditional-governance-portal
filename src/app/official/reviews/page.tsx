import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { changeDocumentStatus } from "../documents/actions";

const field="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm";
const button="rounded-lg bg-forest-950 px-4 py-2 text-sm font-semibold text-white";
const tabs=["submitted","approved","rejected","history"] as const;
const names={submitted:"Pending review",approved:"Awaiting publication",rejected:"Returned",history:"Decision history"};
export default async function ReviewQueue({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
 const a=await verifyOfficialAccess();
 if(a.status==="unauthenticated") redirect("/official-access");
 if(a.status!=="authorised"||a.membership.role_code!=="authority_admin") redirect("/official?error=unauthorised");
 const db=await createClient(), authority=a.membership.authority_id;
 const params=await searchParams;
 const tab=tabs.find(t=>t===params.tab)??"submitted";
 const page=Math.max(1,Math.min(10000,Number.isSafeInteger(Number(params.page))?Number(params.page):1));
 const counts=await Promise.all(["submitted","approved","rejected"].map(status=>db.schema("makgotla").from("governance_documents").select("id",{count:"exact",head:true}).eq("authority_id",authority).eq("document_status",status)));
 const docs=tab==="history"?null:await db.schema("makgotla").from("governance_documents").select("id,title,reference_number,category,version_number,document_status,uploaded_by,review_notes,updated_at",{count:"exact"}).eq("authority_id",authority).eq("document_status",tab).order("updated_at",{ascending:false}).order("id",{ascending:false}).range((page-1)*25,page*25-1);
 const events=tab==="history"?await db.schema("makgotla").from("governance_document_events").select("id,document_id,actor_id,new_status,version_number,event_details,created_at",{count:"exact"}).eq("authority_id",authority).eq("event_type","status_changed").in("new_status",["approved","rejected"]).order("created_at",{ascending:false}).order("id",{ascending:false}).range((page-1)*25,page*25-1):null;
 const ids=[...new Set((events?.data??[]).map(e=>e.document_id))];
 const titles=ids.length?await db.schema("makgotla").from("governance_documents").select("id,title,reference_number").eq("authority_id",authority).in("id",ids):null;
 const titleMap=new Map((titles?.data??[]).map(d=>[d.id,d]));
 const total=docs?.count??events?.count??0, pages=Math.max(1,Math.ceil(total/25));
 const url=(p:number)=>"/official/reviews?tab="+tab+"&page="+p;
 const status=typeof params.status==="string"?params.status:"";
 return <main className="min-h-screen bg-[#f7f6f1] text-stone-800"><header className="border-b bg-white"><div className="mx-auto max-w-5xl px-5 py-5"><Link href="/official" className="font-semibold text-forest-800">← Official workspace</Link><h1 className="mt-3 text-2xl font-bold text-forest-950">Governance review queue</h1><p className="text-sm text-stone-600">Review submissions, track returns and inspect decision history.</p></div></header>
 <div className="mx-auto max-w-5xl space-y-5 px-5 py-6">
 {status==="updated"&&<p role="status" className="rounded-lg bg-white p-3">Document status updated.</p>}
 {status==="error"&&<p role="alert" className="rounded-lg bg-white p-3">Decision could not be saved. A different administrator must review the document.</p>}
 {status==="invalid"&&<p role="alert" className="rounded-lg bg-white p-3">Check the decision and required return reason.</p>}
 <nav aria-label="Review queue" className="flex flex-wrap gap-2">{tabs.map((t,i)=><Link key={t} href={"/official/reviews?tab="+t} aria-current={tab===t?"page":undefined} className={tab===t?button:"rounded-lg border bg-white px-4 py-2 text-sm"}>{names[t]}{i<3?" ("+(counts[i].error?"—":counts[i].count??0)+")":""}</Link>)}</nav>
 <p className="text-sm"><Link href="/official/documents" className="font-semibold text-forest-800 underline">Open document register</Link></p>
 {(docs?.error||events?.error||titles?.error||counts.some(c=>c.error))&&<p role="alert">Some review records could not be loaded.</p>}
 <section className="space-y-3"><h2 className="text-lg font-semibold">{names[tab]} ({total})</h2>
 {!total&&!docs?.error&&!events?.error&&<p className="rounded-xl border bg-white p-5">No records in this view.</p>}
 {(docs?.data??[]).map(d=><article key={d.id} className="space-y-3 rounded-xl border bg-white p-5">
 <p className="text-xs uppercase text-stone-500">{d.category} · Version {d.version_number}</p><h3 className="font-semibold">{d.title}</h3>
 {d.reference_number&&<p className="text-sm">Ref: {d.reference_number}</p>}
 {d.review_notes&&<p className="text-sm">Review notes: {d.review_notes}</p>}
 <p className="text-xs text-stone-500">Updated {new Date(d.updated_at).toLocaleDateString("en-ZA",{timeZone:"Africa/Johannesburg"})}</p>
 <Link href={"/official/documents?q="+encodeURIComponent(d.reference_number||d.title)} className="text-sm font-semibold text-forest-800 underline">Find in document register</Link>
 {tab==="submitted"&&(d.uploaded_by===a.user.id?<p className="text-sm text-stone-600">Another administrator must review your submission.</p>:<div className="grid gap-3 md:grid-cols-2">
 <form action={changeDocumentStatus} className="space-y-2"><input type="hidden" name="id" value={d.id}/><input type="hidden" name="next" value="approved"/><input type="hidden" name="returnTo" value="reviews"/><label className="text-sm">Approval notes (optional)<input name="notes" maxLength={1000} className={field}/></label><button className={button}>Approve</button></form>
 <form action={changeDocumentStatus} className="space-y-2"><input type="hidden" name="id" value={d.id}/><input type="hidden" name="next" value="rejected"/><input type="hidden" name="returnTo" value="reviews"/><label className="text-sm">Reason for return<input name="notes" required minLength={5} maxLength={1000} className={field}/></label><button className="rounded-lg border px-4 py-2 text-sm">Return</button></form></div>)}
 {tab==="approved"&&<form action={changeDocumentStatus}><input type="hidden" name="id" value={d.id}/><input type="hidden" name="next" value="published"/><input type="hidden" name="returnTo" value="reviews"/><button className={button}>Publish to register</button></form>}
 {tab==="rejected"&&<form action={changeDocumentStatus}><input type="hidden" name="id" value={d.id}/><input type="hidden" name="next" value="draft"/><input type="hidden" name="returnTo" value="reviews"/><button className={button}>Reopen draft</button></form>}
 </article>)}
 {(events?.data??[]).map(e=><article key={e.id} className="space-y-2 rounded-xl border bg-white p-5"><h3 className="font-semibold">{titleMap.get(e.document_id)?.title??"Governance document"}</h3><p className="text-sm capitalize">{e.new_status} · Version {e.version_number}</p><p className="text-xs text-stone-500">{new Date(e.created_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})} SAST · Reviewer: {e.actor_id??"Not recorded"}</p>{typeof e.event_details?.review_notes==="string"&&<p className="text-sm">Notes: {e.event_details.review_notes}</p>}</article>)}
 {pages>1&&<nav aria-label="Pagination" className="flex gap-4 text-sm">{page>1&&<Link href={url(page-1)} className="underline">Previous</Link>}<span>Page {page} of {pages}</span>{page<pages&&<Link href={url(page+1)} className="underline">Next</Link>}</nav>}
 </section></div></main>;
}
