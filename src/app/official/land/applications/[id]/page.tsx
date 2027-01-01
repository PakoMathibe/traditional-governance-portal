import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { addLandApplicationInternalNote, requestLandApplicationInformation, closeLandInformationRequest } from "../../actions";

type Application = { id:string; application_number:string; application_type:string; applicant_person_id:string; household_id:string|null; requested_parcel_id:string|null; proposed_use:string; applicant_notes:string|null; evidence_description:string|null; evidence_reference:string|null; status:string; submitted_at:string; reviewed_at:string|null; rejection_reason:string|null };
type Person = { id:string; legal_first_name:string; legal_surname:string; person_number:string|null };
type Parcel = { id:string; parcel_reference:string; parcel_name:string|null; village_or_area:string; land_type:string; parcel_status:string };
type Note = { id:number; note:string; created_by:string; created_at:string };
type Request = { id:string; request_text:string; due_date:string|null; request_status:string; requested_at:string; response_text:string|null; responded_at:string|null };
type Event = { id:number; event_type:string; from_status:string|null; to_status:string; public_note:string|null; actor_user_id:string|null; occurred_at:string };
type Document = { id:string; document_category:string; original_file_name:string; mime_type:string; size_bytes:number; upload_status:string; document_status:string; uploaded_at:string; public_review_note:string|null };
const field="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-3 text-sm text-stone-800 outline-none transition focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10";
const label="mb-2 block text-xs font-semibold uppercase tracking-[0.1em] text-stone-500";
function dateLabel(v:string){return new Date(v).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg",dateStyle:"medium",timeStyle:"short"});}
function pill(s:string){return "inline-flex rounded-full px-3 py-1.5 text-xs font-semibold capitalize "+(["approved","issued","accepted"].includes(s)?"bg-emerald-50 text-emerald-800":["rejected","cancelled"].includes(s)?"bg-rose-50 text-rose-800":["submitted","under_review","open","awaiting_information","information_submitted"].includes(s)?"bg-amber-50 text-amber-900":"bg-stone-100 text-stone-700");}
export default async function LandApplicationCasePage({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{status?:string}>}){
 const access=await verifyOfficialAccess();
 if(access.status==="unauthenticated")redirect("/official-access");
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official?error=unauthorised");
 const {id}=await params, query=await searchParams, db=await createClient(), authorityId=access.membership.authority_id;
 const {data:app,error}=await db.schema("makgotla").from("land_applications").select("id,application_number,application_type,applicant_person_id,household_id,requested_parcel_id,proposed_use,applicant_notes,evidence_description,evidence_reference,status,submitted_at,reviewed_at,rejection_reason").eq("id",id).eq("authority_id",authorityId).maybeSingle();
 if(error) return <main className="min-h-screen bg-[#f3f5f2] p-8"><div className="mx-auto max-w-3xl rounded-2xl border border-amber-200 bg-white p-8"><h1 className="text-xl font-semibold text-forest-950">Case details unavailable</h1><p className="mt-2 text-sm text-stone-600">The case could not be loaded. Please refresh or return to the intake queue.</p><Link href="/official/intake" className="mt-5 inline-flex rounded-lg bg-forest-950 px-4 py-2.5 text-sm font-semibold text-white">Return to intake</Link></div></main>;
 if(!app)notFound();
 const [personR,parcelR,notesR,requestsR,eventsR,docsR]=await Promise.all([
  db.schema("makgotla").from("people").select("id,legal_first_name,legal_surname,person_number").eq("id",app.applicant_person_id).eq("authority_id",authorityId).maybeSingle(),
  app.requested_parcel_id?db.schema("makgotla").from("land_parcels").select("id,parcel_reference,parcel_name,village_or_area,land_type,parcel_status").eq("id",app.requested_parcel_id).eq("authority_id",authorityId).maybeSingle():Promise.resolve({data:null,error:null}),
  db.schema("makgotla").from("land_application_internal_notes").select("id,note,created_by,created_at").eq("application_id",id).eq("authority_id",authorityId).order("created_at",{ascending:false}).limit(100),
  db.schema("makgotla").from("land_application_information_requests").select("id,request_text,due_date,request_status,requested_at,response_text,responded_at").eq("application_id",id).eq("authority_id",authorityId).order("requested_at",{ascending:false}).limit(100),
  db.schema("makgotla").from("land_application_events").select("id,event_type,from_status,to_status,public_note,actor_user_id,occurred_at").eq("application_id",id).eq("authority_id",authorityId).order("occurred_at",{ascending:false}).limit(100),
  db.schema("makgotla").from("land_application_documents").select("id,document_category,original_file_name,mime_type,size_bytes,upload_status,document_status,uploaded_at,public_review_note").eq("application_id",id).eq("authority_id",authorityId).order("uploaded_at",{ascending:false}).limit(100)
 ]);
 const person=personR.data as Person|null,parcel=parcelR.data as Parcel|null,notes=(notesR.data??[]) as Note[],requests=(requestsR.data??[]) as Request[],events=(eventsR.data??[]) as Event[],documents=(docsR.data??[]) as Document[];
 const loadError=[personR,parcelR,notesR,requestsR,eventsR,docsR].some(r=>r.error);
 const outstanding=requests.filter(r=>r.request_status==="open").length;
 const statusText=query.status==="note-saved"?"Internal note added.":query.status==="information-requested"?"Information request recorded.":null;
 return <main className="min-h-screen bg-[#f3f5f2] text-stone-800">
  <header className="border-b border-stone-200/80 bg-white">
   <div className="mx-auto max-w-[1440px] px-5 py-5 sm:px-8">
    <Link href="/official/intake" className="text-sm font-semibold text-forest-800">← Back to application intake</Link>
    <div className="mt-5 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
     <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Land and PTO · Case workspace</p><h1 className="mt-2 text-3xl font-semibold tracking-tight text-forest-950 sm:text-4xl">{app.application_number}</h1><p className="mt-2 text-sm text-stone-500">{app.application_type.replaceAll("_"," ")} · Received {dateLabel(app.submitted_at)}</p></div>
     <div className="flex flex-wrap items-center gap-3"><span className={pill(app.status)}>{app.status.replaceAll("_"," ")}</span><Link href="/official/land" className="rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50">Open land register</Link></div>
    </div>
   </div>
  </header>
  <div className="mx-auto max-w-[1440px] space-y-7 px-5 py-8 sm:px-8">
   {statusText?<p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{statusText}</p>:null}
   {loadError?<p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">Some case history or related details could not be loaded. The application record itself is available; refresh to retry the related sections.</p>:null}
   <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
    {[["Applicant",person?[person.legal_first_name,person.legal_surname].join(" "):"Unavailable"],["Open information requests",outstanding],["Internal case notes",notes.length],["Supporting documents",documents.length]].map(([k,v])=><article key={String(k)} className="rounded-2xl border border-stone-200/80 bg-white p-5 shadow-sm"><p className="text-xs font-semibold uppercase tracking-[0.12em] text-stone-500">{k}</p><p className="mt-2 text-2xl font-semibold text-forest-950">{v}</p></article>)}
   </section>
   <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(340px,0.8fr)]">
    <div className="space-y-6">
     <section className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm sm:p-7">
      <div className="flex items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">Case overview</p><h2 className="mt-1 text-lg font-semibold text-forest-950">Applicant and request</h2></div><span className={pill(app.status)}>{app.status.replaceAll("_"," ")}</span></div>
      <dl className="mt-6 grid gap-5 sm:grid-cols-2"><div><dt className={label}>Applicant</dt><dd className="text-sm font-semibold text-stone-900">{person?[person.legal_first_name,person.legal_surname].join(" "):"Person record unavailable"}</dd><dd className="mt-1 text-xs text-stone-500">Community reference: {person?.person_number??"Not recorded"}</dd></div><div><dt className={label}>Application category</dt><dd className="text-sm font-semibold capitalize text-stone-900">{app.application_type.replaceAll("_"," ")}</dd></div><div><dt className={label}>Proposed use</dt><dd className="text-sm text-stone-800">{app.proposed_use}</dd></div><div><dt className={label}>Household record</dt><dd className="text-sm text-stone-800">{app.household_id??"No household linked"}</dd></div><div className="sm:col-span-2"><dt className={label}>Applicant statement</dt><dd className="whitespace-pre-wrap text-sm leading-6 text-stone-700">{app.applicant_notes??"No additional statement provided."}</dd></div></dl>
     </section>
     <section className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm sm:p-7">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">Land record</p><h2 className="mt-1 text-lg font-semibold text-forest-950">Requested parcel</h2>
      {parcel?<dl className="mt-5 grid gap-4 sm:grid-cols-2"><div><dt className={label}>Parcel reference</dt><dd className="text-sm font-semibold text-stone-900">{parcel.parcel_reference}</dd></div><div><dt className={label}>Parcel name</dt><dd className="text-sm text-stone-800">{parcel.parcel_name??"Not named"}</dd></div><div><dt className={label}>Village / area</dt><dd className="text-sm text-stone-800">{parcel.village_or_area}</dd></div><div><dt className={label}>Land type / status</dt><dd className="text-sm capitalize text-stone-800">{parcel.land_type.replaceAll("_"," ")} · {parcel.parcel_status.replaceAll("_"," ")}</dd></div></dl>:<p className="mt-4 text-sm text-stone-500">No parcel has been linked to this application yet.</p>}
      {app.evidence_description||app.evidence_reference?<div className="mt-5 rounded-xl bg-stone-50 p-4"><p className={label}>Applicant evidence reference</p><p className="text-sm text-stone-800">{app.evidence_description??"Evidence supplied"} {app.evidence_reference??""}</p></div>:null}
     </section>
     <section className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm sm:p-7">
      <div className="flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">Evidence register</p><h2 className="mt-1 text-lg font-semibold text-forest-950">Applicant documents</h2></div><span className="text-xs text-stone-500">{documents.length} records</span></div>
      {documents.length===0?<p className="mt-5 rounded-xl bg-stone-50 p-4 text-sm text-stone-500">No supporting files have been registered for this application.</p>:<div className="mt-5 divide-y divide-stone-100">{documents.map(d=><article key={d.id} className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"><div><p className="text-sm font-semibold text-stone-900">{d.original_file_name}</p><p className="mt-1 text-xs capitalize text-stone-500">{d.document_category.replaceAll("_"," ")} · {(d.size_bytes/1024).toFixed(0)} KB · {dateLabel(d.uploaded_at)}</p><div className="mt-2 flex gap-2"><span className={pill(d.upload_status)}>{d.upload_status.replaceAll("_"," ")}</span><span className={pill(d.document_status)}>{d.document_status.replaceAll("_"," ")}</span></div>{d.public_review_note?<p className="mt-2 text-xs text-stone-600">Applicant feedback: {d.public_review_note}</p>:null}</div></article>)}</div>}
      <p className="mt-3 text-xs text-stone-500">File access remains in the existing land-document workflow; this workspace displays the registered metadata only.</p>
     </section>
     <section className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm sm:p-7">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">Activity</p><h2 className="mt-1 text-lg font-semibold text-forest-950">Application history</h2>
      {events.length===0?<p className="mt-5 text-sm text-stone-500">No workflow events have been recorded yet.</p>:<ol className="mt-6 space-y-5">{events.map((e,i)=><li key={e.id} className="relative flex gap-4"><div className="flex w-5 shrink-0 flex-col items-center"><span className="mt-1 h-3 w-3 rounded-full border-2 border-emerald-700 bg-white"/>{i<events.length-1?<span className="mt-1 w-px flex-1 bg-stone-200"/>:null}</div><div className="min-w-0 flex-1 pb-1"><p className="text-sm font-semibold capitalize text-stone-900">{e.event_type.replaceAll("_"," ")}</p><p className="mt-1 text-xs text-stone-500">{dateLabel(e.occurred_at)} · {e.from_status?e.from_status.replaceAll("_"," ")+" → ":""}{e.to_status.replaceAll("_"," ")}</p>{e.public_note?<p className="mt-2 whitespace-pre-wrap text-sm text-stone-600">{e.public_note}</p>:null}</div></li>)}</ol>}
     </section>
    </div>
    <aside className="space-y-6">
     <section className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">Internal record</p><h2 className="mt-1 text-lg font-semibold text-forest-950">Add case note</h2><p className="mt-2 text-sm leading-6 text-stone-500">Notes are for authorised staff and are not sent to the applicant.</p>
      <form action={addLandApplicationInternalNote} className="mt-5 space-y-3"><input type="hidden" name="applicationId" value={id}/><textarea name="note" rows={5} maxLength={4000} required className={field} placeholder="Record an internal observation, follow-up or handover..."/><button className="w-full rounded-xl bg-forest-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-forest-800">Save internal note</button></form>
      {notes.length?<div className="mt-6 space-y-3 border-t border-stone-100 pt-5">{notes.slice(0,8).map(n=><article key={n.id} className="rounded-xl bg-stone-50 p-3"><p className="whitespace-pre-wrap text-sm leading-6 text-stone-700">{n.note}</p><p className="mt-2 text-[11px] text-stone-400">{dateLabel(n.created_at)} · Staff record</p></article>)}</div>:null}
     </section>
     <section className="rounded-2xl border border-stone-200/80 bg-white p-6 shadow-sm">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">Applicant follow-up</p><h2 className="mt-1 text-lg font-semibold text-forest-950">Request more information</h2><p className="mt-2 text-sm leading-6 text-stone-500">Create a formal request and set a response due date. This uses the existing applicant-facing information-request workflow.</p>
      <form action={requestLandApplicationInformation} className="mt-5 space-y-3"><input type="hidden" name="applicationId" value={id}/><div><label className={label}>Information required</label><textarea name="requestText" rows={4} maxLength={4000} required className={field} placeholder="Clearly describe the information or supporting evidence needed."/></div><div><label className={label}>Response due date</label><input type="date" name="dueDate" className={field}/></div><button className="w-full rounded-xl border border-emerald-800 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900 transition hover:bg-emerald-100">Create information request</button></form>
      {requests.length?<div className="mt-6 space-y-3 border-t border-stone-100 pt-5">{requests.map(r=><article key={r.id} className="rounded-xl border border-stone-200 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><span className={pill(r.request_status)}>{r.request_status}</span><span className="text-xs text-stone-500">{dateLabel(r.requested_at)}</span></div><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-stone-700">{r.request_text}</p><p className="mt-2 text-xs text-stone-500">Due: {r.due_date??"No due date set"}</p>{r.response_text?<p className="mt-3 rounded-lg bg-stone-50 p-3 text-sm text-stone-700">Applicant response: {r.response_text}</p>:null}{r.request_status==="open"?<form action={closeLandInformationRequest} className="mt-3"><input type="hidden" name="requestId" value={r.id}/><button className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50">Close request</button></form>:null}</article>)}</div>:null}
     </section>
    </aside>
   </div>
   <p className="text-xs leading-6 text-stone-500">This case workspace is authority-administrator only. Internal notes remain separate from applicant-facing requests. Application decisions and land allocation continue through the existing land register workflow. This view does not itself assign a case officer or change the application's decision status.</p>
  </div>
 </main>;
}
