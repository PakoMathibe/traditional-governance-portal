import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

type Event={event_at:string;event_type:string;actor_id:string|null;summary:string;details:Record<string,unknown>|null};
const format=(value:string|null|undefined)=>value?new Date(value).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg",dateStyle:"medium",timeStyle:"short"}):"Not recorded";
const bytes=(value:number)=>value<1024?value+" B":value<1024*1024?(value/1024).toFixed(1)+" KB":(value/1024/1024).toFixed(1)+" MB";

export default async function AppealCaseRecord({searchParams}:{searchParams:Promise<{appeal?:string}>}){
 const access=await verifyOfficialAccess();
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official-access");
 const appealId=(await searchParams).appeal??"";
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(appealId))redirect("/official/land/appeals");
 const db=await createClient();
 const {data:appeal,error}=await db.schema("makgotla").from("succession_decision_appeals")
  .select("id,case_reference,decision_id,person_id,grounds,evidence_statement,status,outcome,reasons,submitted_at,decided_at")
  .eq("id",appealId).eq("authority_id",access.membership.authority_id).maybeSingle();
 if(error||!appeal)redirect("/official/land/appeals");
 const [authority,hearingResult,publication,implementation,timeline,family]=await Promise.all([
  db.schema("makgotla").from("traditional_authorities").select("name,province,district,municipality").eq("id",access.membership.authority_id).maybeSingle(),
  db.schema("makgotla").from("succession_appeal_hearings").select("id,reviewer_id,scheduled_at,venue,status,adjudicated_at,recommendation,reasons,minimum_notice_hours").eq("appeal_id",appealId).eq("authority_id",access.membership.authority_id).order("created_at",{ascending:false}),
  db.schema("makgotla").from("appeal_decision_publications").select("published_at,publication_note,acknowledged_at").eq("appeal_id",appealId).eq("authority_id",access.membership.authority_id).maybeSingle(),
  db.schema("makgotla").from("appeal_implementation_records").select("status,plan,due_at,recorded_at,completion_note").eq("appeal_id",appealId).eq("authority_id",access.membership.authority_id).maybeSingle(),
  db.schema("makgotla").rpc("appeal_lifecycle_timeline",{p_appeal_id:appealId}),
  db.schema("makgotla").from("succession_family_participants").select("id,person_id,relationship,status").eq("appeal_id",appealId).eq("authority_id",access.membership.authority_id)
 ]);
 const hearings=hearingResult.data??[];
 const hearingIds=hearings.map(h=>h.id);
 const [notices,evidence,responses]=await Promise.all([
  hearingIds.length?db.schema("makgotla").from("appeal_hearing_notices").select("hearing_id,recipient_type,channel,status,issued_at,served_at,acknowledged_at,proof_reference").in("hearing_id",hearingIds).eq("authority_id",access.membership.authority_id):Promise.resolve({data:[]}),
  hearingIds.length?db.schema("makgotla").from("appeal_hearing_evidence").select("id,hearing_id,reference,created_at,review_status,reviewed_at").in("hearing_id",hearingIds):Promise.resolve({data:[]}),
  (family.data??[]).length?db.schema("makgotla").from("succession_family_responses").select("id,participant_id,response,submitted_at,review_status").in("participant_id",(family.data??[]).map(p=>p.id)).eq("authority_id",access.membership.authority_id):Promise.resolve({data:[]})
 ]);
 const responseIds=(responses.data??[]).map(r=>r.id);
 const attachments=responseIds.length?await db.schema("makgotla").from("succession_family_response_attachments")
  .select("response_id,original_file_name,mime_type,size_bytes,upload_status,uploaded_at,sha256,integrity_recorded_at").in("response_id",responseIds).eq("authority_id",access.membership.authority_id):{data:[]};
 const events=(timeline.data??[]) as Event[];
 const generatedAt=new Date().toISOString();
 return <main className="min-h-screen bg-[#f7f6f1] p-5 print:bg-white print:p-0"><div className="mx-auto max-w-5xl space-y-5 print:max-w-none">
  <nav className="flex flex-wrap justify-between gap-3 print:hidden"><Link href="/official/land/appeals">← Appeals register</Link><div className="flex gap-3"><Link href={"/official/land/appeal-timeline?appeal="+appealId}>Lifecycle timeline</Link><span className="rounded border bg-white px-3 py-2 text-sm">Print this page with Ctrl+P / Cmd+P</span></div></nav>
  <header className="rounded-xl bg-white p-6 print:rounded-none print:border-b print:border-black">
   <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">Makgotla · Appeal case record</p>
   <h1 className="mt-2 text-3xl font-bold">{appeal.case_reference}</h1>
   <p className="mt-1 text-lg">{authority.data?.name??"Traditional authority"}</p>
   <p className="mt-1 text-sm text-slate-500">{[authority.data?.municipality,authority.data?.district,authority.data?.province].filter(Boolean).join(" · ")}</p>
   <div className="mt-5 grid gap-3 sm:grid-cols-3"><div><p className="text-xs text-slate-500">Case status</p><p className="font-semibold">{appeal.status}</p></div><div><p className="text-xs text-slate-500">Submitted</p><p className="font-semibold">{format(appeal.submitted_at)}</p></div><div><p className="text-xs text-slate-500">Generated</p><p className="font-semibold">{format(generatedAt)}</p></div></div>
  </header>
  <section className="rounded-xl bg-white p-6"><h2 className="text-lg font-semibold">Appeal particulars</h2><dl className="mt-3 grid gap-3 sm:grid-cols-2"><div><dt className="text-xs text-slate-500">Original decision reference</dt><dd className="break-all">{appeal.decision_id}</dd></div><div><dt className="text-xs text-slate-500">Appellant person record</dt><dd className="break-all">{appeal.person_id}</dd></div><div className="sm:col-span-2"><dt className="text-xs text-slate-500">Grounds</dt><dd className="whitespace-pre-wrap">{appeal.grounds}</dd></div><div className="sm:col-span-2"><dt className="text-xs text-slate-500">Submitted evidence statement</dt><dd className="whitespace-pre-wrap">{appeal.evidence_statement||"None recorded"}</dd></div><div><dt className="text-xs text-slate-500">Outcome</dt><dd>{appeal.outcome??"Pending"}</dd></div><div><dt className="text-xs text-slate-500">Decision date</dt><dd>{format(appeal.decided_at)}</dd></div><div className="sm:col-span-2"><dt className="text-xs text-slate-500">Decision reasons</dt><dd className="whitespace-pre-wrap">{appeal.reasons??"Not recorded"}</dd></div></dl></section>
  <section className="rounded-xl bg-white p-6"><h2 className="text-lg font-semibold">Hearing and service register</h2>{hearings.length?hearings.map(h=><article key={h.id} className="mt-3 border-t pt-3"><p className="font-semibold">{format(h.scheduled_at)} · {h.status}</p><p>{h.venue} · Reviewer {h.reviewer_id}</p><p className="text-sm text-slate-600">Minimum notice: {h.minimum_notice_hours} hours · Adjudicated: {format(h.adjudicated_at)}</p><p className="mt-2 text-sm">Notices: {(notices.data??[]).filter(n=>n.hearing_id===h.id).length}</p>{(notices.data??[]).filter(n=>n.hearing_id===h.id).map((n,i)=><p key={i} className="text-sm text-slate-600">{n.recipient_type} · {n.channel} · {n.status} · served {format(n.served_at)}{n.proof_reference?" · proof: "+n.proof_reference:""}</p>)}</article>):<p className="mt-2 text-sm text-slate-600">No hearing record found.</p>}</section>
  <section className="rounded-xl bg-white p-6"><h2 className="text-lg font-semibold">Family participation and attachments index</h2>{(family.data??[]).length?(family.data??[]).map(p=>{const response=(responses.data??[]).find(r=>r.participant_id===p.id);const files=(attachments.data??[]).filter(f=>f.response_id===response?.id);return <article key={p.id} className="mt-3 border-t pt-3"><p className="font-semibold">{p.relationship} · {p.status}</p><p className="text-xs text-slate-500">Person record: {p.person_id} · Response: {response?.response??"Not submitted"} · Review: {response?.review_status??"Not reviewed"}</p>{files.length?files.map((f,i)=><p key={i} className="text-sm">{f.original_file_name} · {f.mime_type} · {bytes(Number(f.size_bytes))} · {f.upload_status} · {format(f.uploaded_at)}{f.sha256?" · SHA-256 "+f.sha256:" · No checksum recorded"}{f.integrity_recorded_at?" · Checksum recorded "+format(f.integrity_recorded_at):""}</p>):<p className="text-sm text-slate-500">No attachment indexed.</p>}</article>}):<p className="mt-2 text-sm text-slate-600">No family participants recorded.</p>}</section>
  <section className="rounded-xl bg-white p-6"><h2 className="text-lg font-semibold">Hearing evidence index</h2>{(evidence.data??[]).length?(evidence.data??[]).map(e=><p key={e.id} className="mt-2 border-t pt-2 text-sm">{e.reference} · submitted {format(e.created_at)} · review {e.review_status??"Pending"} · reviewed {format(e.reviewed_at)}</p>):<p className="mt-2 text-sm text-slate-600">No hearing evidence entries recorded.</p>}</section>
  <section className="rounded-xl bg-white p-6"><h2 className="text-lg font-semibold">Publication and implementation</h2><p className="mt-2 text-sm">Outcome published: {format(publication.data?.published_at)} · Acknowledged: {format(publication.data?.acknowledged_at)}</p>{publication.data?.publication_note?<p className="text-sm">Publication note: {publication.data.publication_note}</p>:null}<p className="mt-2 text-sm">Implementation: {implementation.data?.status??"No plan"} · Due: {format(implementation.data?.due_at)} · Completed: {format(implementation.data?.recorded_at)}</p>{implementation.data?.plan?<p className="text-sm">Plan: {implementation.data.plan}</p>:null}</section>
  <section className="rounded-xl bg-white p-6"><h2 className="text-lg font-semibold">Lifecycle chronology</h2>{events.length?events.map((e,i)=><article key={e.event_at+e.event_type+i} className="mt-3 border-t pt-2"><p className="font-medium">{e.summary}</p><p className="text-xs text-slate-500">{format(e.event_at)} · {e.event_type.replaceAll("_"," ")}{e.actor_id?" · Actor "+e.actor_id:""}</p></article>):<p className="mt-2 text-sm">No timeline events returned.</p>}</section>
  <footer className="rounded-xl border-2 border-dashed border-amber-600 bg-amber-50 p-5 print:rounded-none"><p className="font-bold tracking-wide text-amber-900">UNSIGNED / NOT CERTIFIED</p><p className="mt-1 text-sm text-amber-900">This is a system-generated working report. It has not been digitally signed, certified, sealed or verified as an official copy. The generated timestamp does not constitute an authorised sign-off.</p><div className="mt-6 grid gap-6 sm:grid-cols-2"><div className="border-t border-slate-500 pt-2 text-sm">Prepared by: {access.user.email??"Authenticated authority administrator"}<br/>Date: __________________</div><div className="border-t border-slate-500 pt-2 text-sm">Authorised sign-off: __________________<br/>Designation / date: __________________</div></div><p className="mt-4 text-xs text-slate-600">Generated {format(generatedAt)} · Case {appeal.case_reference}</p></footer>
 </div></main>;
}
