import { submitDocumentVersion } from "../actions";
import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const date=(s:string)=>new Date(s).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"});
const link="font-semibold text-forest-800 underline";
export default async function DocumentInspection({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}) {
 const a=await verifyOfficialAccess();
 if(a.status==="unauthenticated") redirect("/official-access");
 if(a.status!=="authorised"||a.membership.role_code!=="authority_admin") redirect("/official?error=unauthorised");
 const {id}=await params;
 if(!uuid.test(id)) notFound();
 const db=await createClient(), authority=a.membership.authority_id;
 const {data:doc,error}=await db.schema("makgotla").from("governance_documents").select("id,title,category,reference_number,description,document_status,version_number,original_file_name,created_at,updated_at,effective_date,review_notes,reviewed_at,reviewed_by,uploaded_by").eq("id",id).eq("authority_id",authority).maybeSingle();
 if(error) throw new Error("Unable to load document");
 if(!doc) notFound();
 const p=await searchParams;
 const page=(v:unknown)=>{const n=Number(v);return Number.isSafeInteger(n)&&n>0&&n<=10000?n:1;};
 const vp=page(p.versions), ep=page(p.events);
 const [versions,events]=await Promise.all([
 db.schema("makgotla").from("governance_document_versions").select("id,version_number,storage_path,original_file_name,mime_type,size_bytes,uploaded_by,created_at",{count:"exact"}).eq("authority_id",authority).eq("document_id",id).order("version_number",{ascending:false}).range((vp-1)*25,vp*25-1),
 db.schema("makgotla").from("governance_document_events").select("id,event_type,old_status,new_status,version_number,actor_id,event_details,created_at",{count:"exact"}).eq("authority_id",authority).eq("document_id",id).order("created_at",{ascending:false}).order("id",{ascending:false}).range((ep-1)*25,ep*25-1)
 ]);
 const files=await Promise.all((versions.data??[]).map(async v=>{const {data}=await db.storage.from("makgotla-governance-records").createSignedUrl(v.storage_path,600);return {...v,url:data?.signedUrl??null};}));
 const url=(v:number,e:number)=>"/official/documents/"+id+"?versions="+v+"&events="+e;
 const pagination=(current:number,total:number,kind:"versions"|"events")=>total>25?<nav className="flex gap-4 text-sm" aria-label={kind+" pagination"}>{current>1&&<Link className={link} href={url(kind==="versions"?current-1:vp,kind==="events"?current-1:ep)}>Previous</Link>}<span>Page {current} of {Math.ceil(total/25)}</span>{current*25<total&&<Link className={link} href={url(kind==="versions"?current+1:vp,kind==="events"?current+1:ep)}>Next</Link>}</nav>:null;
 return <main className="min-h-screen bg-[#f7f6f1] text-stone-800"><header className="border-b bg-white"><div className="mx-auto max-w-5xl px-5 py-5"><Link href="/official/documents" className={link}>← Document register</Link><h1 className="mt-3 text-2xl font-bold text-forest-950">{doc.title}</h1><p className="text-sm text-stone-600">Document inspection · {doc.document_status} · Version {doc.version_number}</p></div></header>
 <div className="mx-auto max-w-5xl space-y-5 px-5 py-6">
 <section className="space-y-2 rounded-xl border bg-white p-5"><h2 className="text-lg font-semibold">Document details</h2>
 <p className="text-sm">Category: {doc.category} · Reference: {doc.reference_number||"Not assigned"}</p>
 {doc.description&&<p className="whitespace-pre-wrap text-sm">{doc.description}</p>}
 <p className="text-sm">Created: {date(doc.created_at)} SAST</p><p className="text-sm">Last updated: {date(doc.updated_at)} SAST</p>
 {doc.effective_date&&<p className="text-sm">Effective date: {doc.effective_date}</p>}
 <p className="text-xs text-stone-600">Original uploader: {doc.uploaded_by}</p>
 {doc.reviewed_at&&<p className="text-sm">Last review: {date(doc.reviewed_at)} SAST · {doc.reviewed_by||"Reviewer not recorded"}</p>}
 {doc.review_notes&&<p className="whitespace-pre-wrap text-sm">Review notes: {doc.review_notes}</p>}
 <Link href="/official/reviews" className={link}>Open review queue</Link><p><Link href={"/official/documents/"+id+"/acknowledgements"} className={link}>Acknowledgement settings and report</Link></p></section>
 {p.status==="version-created"&&<p role="status" className="rounded-lg border bg-white p-3">New version saved as a draft. Submit it for a fresh review from the document register.</p>}
 {p.status==="invalid"&&<p role="alert">Choose a supported file of up to 10 MB.</p>}
 {p.status==="stale"&&<p role="alert">The document changed. Refresh before uploading a new version.</p>}
 {p.status==="error"&&<p role="alert">The version could not be confirmed. Refresh and check the history before retrying.</p>}
 {["approved","published"].includes(doc.document_status)&&<section className="space-y-3 rounded-xl border bg-white p-5">
 <h2 className="text-lg font-semibold">Upload replacement version</h2>
 <p className="text-sm">The previous file remains in history. The new version returns to draft and requires fresh approval before publication.</p>
 <form action={submitDocumentVersion} className="space-y-3">
 <input type="hidden" name="id" value={id}/><input type="hidden" name="version" value={doc.version_number}/>
 <label className="block text-sm">Replacement file (PDF, DOCX, XLSX, JPEG or PNG; maximum 10 MB)
 <input className="mt-2 block w-full rounded border p-2" type="file" name="file" required accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png"/></label>
 <button className="rounded-lg bg-forest-800 px-4 py-2 font-semibold text-white" type="submit">Create version {doc.version_number+1}</button>
 </form></section>}
 <section className="space-y-3"><h2 className="text-lg font-semibold">File versions ({versions.count??0})</h2><p className="text-sm text-stone-600">Historical files are read-only. Private links expire after 10 minutes.</p>
 {versions.error&&<p role="alert">Version history could not be loaded.</p>}
 {!versions.error&&!files.length&&<p>No versions found on this page.</p>}
 {files.map(v=><article key={v.id} className="space-y-2 rounded-xl border bg-white p-5"><h3 className="font-semibold">Version {v.version_number}{v.version_number===doc.version_number?" · Current":""}</h3><p className="text-sm">{v.original_file_name} · {Math.ceil(v.size_bytes/1024)} KB</p><p className="text-xs text-stone-600">{date(v.created_at)} SAST · Uploaded by {v.uploaded_by}</p>{v.url?<a className={link} href={v.url} target="_blank" rel="noreferrer">Open version {v.version_number}</a>:<p className="text-sm">File link unavailable.</p>}</article>)}
 {pagination(vp,versions.count??0,"versions")}</section>
 <section className="space-y-3"><h2 className="text-lg font-semibold">Lifecycle timeline ({events.count??0})</h2>
 {events.error&&<p role="alert">Activity history could not be loaded.</p>}
 {!events.error&&!events.data?.length&&<p>No activity found on this page.</p>}
 {(events.data??[]).map(e=><article key={e.id} className="space-y-2 rounded-xl border bg-white p-5"><h3 className="font-semibold">{e.event_type.replaceAll("_"," ")} · Version {e.version_number??"—"}</h3><p className="text-sm">{e.old_status?e.old_status+" → ":""}{e.new_status||"No status change"}</p><p className="text-xs text-stone-600">{date(e.created_at)} SAST · Actor: {e.actor_id||"Not recorded"}</p>{typeof e.event_details?.review_notes==="string"&&<p className="whitespace-pre-wrap text-sm">Review notes: {e.event_details.review_notes}</p>}</article>)}
 {pagination(ep,events.count??0,"events")}</section></div></main>;
}
