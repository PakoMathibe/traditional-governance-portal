import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
import {uploadGovernanceDocument,changeDocumentStatus} from "./actions";
import {parseRegisterFilters, registerQuery, categories, statuses} from "./filters";
const field="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm",button="rounded-lg bg-forest-950 px-4 py-2 text-sm font-semibold text-white";
const labels:Record<string,string>={constitution:"Constitution",customary_instrument:"Customary instrument",policy:"Policy",procedure:"Procedure",minutes:"Meeting minutes",resolution:"Resolution",report:"Report",circular:"Circular",other:"Other"};
const messages:Record<string,string>={uploaded:"Document added as a draft.",updated:"Document status updated.",invalid:"Check the document details and permitted workflow transition.",error:"The document could not be saved. Review decisions require a different administrator from the uploader."};
export default async function GovernanceDocuments({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const a=await verifyOfficialAccess();if(a.status==="unauthenticated")redirect("/official-access");if(a.status!=="authorised"||a.membership.role_code!=="authority_admin")redirect("/official?error=unauthorised");
 const db=await createClient(),authority=a.membership.authority_id;
 const params=await searchParams, filters=parseRegisterFilters(params);
 const base=db.schema("makgotla").from("governance_documents").select("id,category,reference_number,title,description,review_notes,document_status,version_number,original_file_name,mime_type,size_bytes,storage_path,created_at,effective_date,meeting_id,resolution_id,body_id",{count:"exact"}).eq("authority_id",authority);
 let query=base;
 if(filters.q) query=query.or(`title.ilike.%${filters.q}%,reference_number.ilike.%${filters.q}%,original_file_name.ilike.%${filters.q}%`);
 if(filters.category) query=query.eq("category",filters.category);
 if(filters.status) query=query.eq("document_status",filters.status);
 if(filters.body) query=query.eq("body_id",filters.body);
 const [docs,meetings,resolutions,bodies]=await Promise.all([
  query.order("created_at",{ascending:false}).order("id",{ascending:false}).range((filters.page-1)*25,filters.page*25-1),
  db.schema("makgotla").from("governance_meetings").select("id,title").eq("authority_id",authority).order("starts_at",{ascending:false}).limit(200),
  db.schema("makgotla").from("governance_resolutions").select("id,title,resolution_number").eq("authority_id",authority).order("created_at",{ascending:false}).limit(300),
  db.schema("makgotla").from("governance_bodies").select("id,name").eq("authority_id",authority).order("name")
 ]);
 const status=typeof params.status==="string"?params.status:undefined;
 const total=docs.count??0, pages=Math.max(1,Math.ceil(total/25));
 const exportUrl="/official/documents/export?"+registerQuery(filters);
 const pageUrl=(page:number)=>"/official/documents?"+registerQuery({...filters,page});
 const rows=docs.data??[];
 const links=await Promise.all(rows.map(async d=>{const {data}=await db.storage.from("makgotla-governance-records").createSignedUrl(d.storage_path,600);return [d.id,data?.signedUrl??null] as const;}));
 const urls=new Map(links);
 const fmt=(n:number)=>n<1048576?Math.ceil(n/1024)+" KB":(n/1048576).toFixed(1)+" MB";
 return <main className="min-h-screen bg-[#f7f6f1] text-stone-800"><header className="border-b bg-white"><div className="mx-auto max-w-5xl px-5 py-5"><Link href="/official" className="font-semibold text-forest-800">← Official workspace</Link><h1 className="mt-3 text-2xl font-bold text-forest-950">Governance document register</h1><p className="text-sm text-stone-600">Controlled records for governing instruments, policies, minutes, resolutions and reports.</p></div></header>
 <div className="mx-auto max-w-5xl space-y-5 px-5 py-6">{status&&messages[status]&&<p role="status" className="rounded-lg bg-white p-3">{messages[status]}</p>}{docs.error&&<p role="alert">Document records could not be loaded.</p>}
 <section className="rounded-xl border bg-white p-5"><h2 className="mb-3 text-lg font-semibold">Register a document</h2><p className="mb-4 text-sm text-stone-600">Uploads are private and limited to 10 MB: PDF, DOCX, XLSX, JPEG or PNG. New records start as drafts.</p>
 <form action={uploadGovernanceDocument} encType="multipart/form-data" className="grid gap-3 md:grid-cols-2">
 <label className="text-sm">Document title<input name="title" required minLength={2} maxLength={200} className={field}/></label>
 <label className="text-sm">Category<select name="category" required className={field}>{Object.entries(labels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
 <label className="text-sm">Reference number (optional)<input name="reference" maxLength={100} className={field}/></label>
 <label className="text-sm">Effective date (optional)<input name="effectiveDate" type="date" className={field}/></label>
 <label className="text-sm">Related governance body<select name="bodyId" className={field}><option value="">None</option>{(bodies.data??[]).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
 <label className="text-sm">Related meeting<select name="meetingId" className={field}><option value="">None</option>{(meetings.data??[]).map(x=><option key={x.id} value={x.id}>{x.title}</option>)}</select></label>
 <label className="text-sm">Related resolution<select name="resolutionId" className={field}><option value="">None</option>{(resolutions.data??[]).map(x=><option key={x.id} value={x.id}>{x.resolution_number?x.resolution_number+" · ":""}{x.title}</option>)}</select></label>
 <label className="text-sm md:col-span-2">Description<textarea name="description" rows={3} maxLength={4000} className={field}/></label>
 <label className="text-sm md:col-span-2">File<input name="file" type="file" required accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png" className={field}/></label>
 <div><button className={button}>Upload as draft</button></div></form></section>
 <section className="rounded-xl border bg-white p-5"><h2 className="mb-3 text-lg font-semibold">Search and report</h2>
 <form method="get" className="grid gap-3 md:grid-cols-2">
 <label className="text-sm">Title, reference or filename<input name="q" defaultValue={filters.q} maxLength={100} className={field}/></label>
 <label className="text-sm">Category<select name="category" defaultValue={filters.category} className={field}><option value="">All categories</option>{categories.map(v=><option key={v} value={v}>{labels[v]??v}</option>)}</select></label>
 <label className="text-sm">Workflow status<select name="state" defaultValue={filters.status} className={field}><option value="">All statuses</option>{statuses.map(v=><option key={v} value={v}>{v}</option>)}</select></label>
 <label className="text-sm">Governance body<select name="body" defaultValue={filters.body} className={field}><option value="">All bodies</option>{(bodies.data??[]).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
 <div className="flex flex-wrap gap-3"><button className={button}>Apply filters</button><Link href="/official/documents" className="self-center text-sm underline">Clear filters</Link></div></form>
 <p className="mt-3 text-sm"><a href={exportUrl} className="font-semibold text-forest-800 underline">Export filtered register (CSV)</a> · Metadata only; no private file links.</p></section>
 <section className="space-y-3"><h2 className="text-lg font-semibold">Registered documents ({total})</h2>
 {pages>1&&<nav aria-label="Register pagination" className="flex gap-4 text-sm">{filters.page>1&&<Link href={pageUrl(filters.page-1)} className="underline">Previous</Link>}<span>Page {filters.page} of {pages}</span>{filters.page<pages&&<Link href={pageUrl(filters.page+1)} className="underline">Next</Link>}</nav>}{!rows.length&&!docs.error&&<p className="rounded-xl border bg-white p-5 text-sm">No governance documents match this view.</p>}
 {rows.map(d=><article key={d.id} className="space-y-3 rounded-xl border bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-xs uppercase text-stone-500">{labels[d.category]??d.category} · Version {d.version_number}</p><h3 className="font-semibold"><Link className="underline" href={"/official/documents/"+d.id}>{d.title}</Link></h3>{d.reference_number&&<p className="text-sm text-stone-600">Ref: {d.reference_number}</p>}</div><span className="rounded-full bg-stone-100 px-3 py-1 text-xs capitalize">{d.document_status}</span></div>
 {d.description&&<p className="whitespace-pre-wrap text-sm">{d.description}</p>}<p className="text-xs text-stone-500">{d.original_file_name} · {fmt(d.size_bytes)} · Added {new Date(d.created_at).toLocaleDateString("en-ZA")}</p>
 {urls.get(d.id)&&<a className="font-semibold text-forest-800 underline" href={urls.get(d.id)!} target="_blank" rel="noreferrer">Open private document (link expires in 10 minutes)</a>}
 {d.review_notes&&<p className="text-sm text-stone-600">Review notes: {d.review_notes}</p>}
 <div className="flex flex-wrap gap-2">{d.document_status==="draft"&&<form action={changeDocumentStatus}><input type="hidden" name="id" value={d.id}/><input type="hidden" name="next" value="submitted"/><button className={button}>Submit for review</button></form>}
 {d.document_status==="rejected"&&<form action={changeDocumentStatus}><input type="hidden" name="id" value={d.id}/><input type="hidden" name="next" value="draft"/><button className="rounded-lg border px-4 py-2 text-sm">Reopen draft</button></form>}
 {d.document_status==="submitted"&&<><form action={changeDocumentStatus} className="space-y-2"><input type="hidden" name="id" value={d.id}/><input type="hidden" name="next" value="approved"/><input name="notes" placeholder="Review notes (optional)" maxLength={1000} className={field}/><button className={button}>Approve</button></form><form action={changeDocumentStatus} className="space-y-2"><input type="hidden" name="id" value={d.id}/><input type="hidden" name="next" value="rejected"/><input name="notes" placeholder="Reason for return" required minLength={5} maxLength={1000} className={field}/><button className="rounded-lg border px-4 py-2 text-sm">Return</button></form></>}
 {d.document_status==="approved"&&<form action={changeDocumentStatus}><input type="hidden" name="id" value={d.id}/><input type="hidden" name="next" value="published"/><button className={button}>Publish to register</button></form>}
 {["approved","published"].includes(d.document_status)&&<form action={changeDocumentStatus}><input type="hidden" name="id" value={d.id}/><input type="hidden" name="next" value="archived"/><button className="rounded-lg border px-4 py-2 text-sm">Archive</button></form>}
 </div></article>)}</section></div></main>;
}
