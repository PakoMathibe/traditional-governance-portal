import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { objectionReviewAction } from "./actions";

type FamilyResponse = {
  id: string; participant_id: string; response: string; statement: string;
  evidence_reference: string | null; submitted_at: string; review_status: string | null;
  review_note: string | null;
};
type FamilyParticipant = {
  id: string; appeal_id: string; person_id: string; relationship: string;
  status: string; nominated_by: string | null;
};
type FamilyResponseAttachment = {
  id: string; response_id: string; original_file_name: string; mime_type: string;
  size_bytes: number; storage_path: string;
};
type FamilyReadiness = {
  verified_family_members: number; responses_received: number;
  responses_outstanding: number; unresolved_objections: number; ready: boolean;
};
export default async function FamilyObjections({searchParams}:{searchParams:Promise<{status?:string}>}) {
 const access=await verifyOfficialAccess();
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin") redirect("/official-access");
 const db=await createClient(), authorityId=access.membership.authority_id;
 const [responses,participants]=await Promise.all([
  db.schema("makgotla").from("succession_family_responses").select("id,participant_id,response,statement,evidence_reference,submitted_at,review_status,review_note").eq("authority_id",authorityId).eq("response","objects").order("submitted_at",{ascending:false}).limit(1000),
  db.schema("makgotla").from("succession_family_participants").select("id,appeal_id,person_id,relationship,status,nominated_by").eq("authority_id",authorityId).limit(2000)
 ]);
 const responseRows=(responses.data??[]) as FamilyResponse[];\n const participantRows=(participants.data??[]) as FamilyParticipant[];\n const responseIds=responseRows.map((r)=>r.id);
 const {data:attachments}=responseIds.length
  ? await db.schema("makgotla").from("succession_family_response_attachments").select("id,response_id,original_file_name,mime_type,size_bytes,storage_path").eq("authority_id",authorityId).eq("upload_status","available").in("response_id",responseIds)
  : {data:[] as FamilyResponseAttachment[]};
 const attachmentRows=(attachments??[]) as FamilyResponseAttachment[];\n const links=await Promise.all(attachmentRows.map(async(a)=>{
  const {data}=await db.storage.from("makgotla-land-evidence").createSignedUrl(a.storage_path,300);
  return [a.id,data?.signedUrl??null] as const;
 }));
 const linkMap=new Map(links), attachmentMap=new Map<string,FamilyResponseAttachment[]>();
 for(const a of attachmentRows) attachmentMap.set(a.response_id,[...(attachmentMap.get(a.response_id)??[]),a]);
 const pMap=new Map(participantRows.map((p)=>[p.id,p]));
 const appealIds=[...new Set(participantRows.map((p)=>p.appeal_id))];
 const readiness=await Promise.all(appealIds.map(async(id)=>{\n  const result=await db.schema("makgotla").rpc("succession_family_readiness",{p_appeal_id:id});\n  return {id,data:result.data as FamilyReadiness|null,error:result.error};\n }));
 const status=(await searchParams).status;
 return <main className="min-h-screen bg-[#f7f6f1] p-5"><div className="mx-auto max-w-5xl space-y-5">
  <Link href="/official/land/family-register">← Family register</Link>
  <h1 className="text-2xl font-semibold">Family objections and readiness</h1>
  <p className="text-sm text-stone-600">Objections must be reviewed by an authority administrator other than the nominator or the person who submitted the objection. An unresolved objection blocks family readiness. Supporting files are private and available only to the submitter and authorised authority administrators.</p>
  {status?<p role="status">{status==="saved"?"Objection review saved.":"Review could not be saved. Confirm independent reviewer eligibility and provide a reason."}</p>:null}
  {responses.error||participants.error?<p role="alert">Unable to load family participation records.</p>:null}
  <section className="space-y-3"><h2 className="text-lg font-semibold">Readiness by appeal</h2>
   {readiness.map(({id,data,error})=><article key={id} className="rounded-xl bg-white p-4"><h3 className="font-medium">Appeal {id}</h3>{error||!data?<p className="text-sm text-red-700">Readiness could not be calculated.</p>:<><p className="mt-2 text-sm">Verified family members: {data.verified_family_members} · Responses: {data.responses_received} · Outstanding: {data.responses_outstanding} · Unresolved objections: {data.unresolved_objections}</p><p className="mt-2 text-sm font-semibold">{data.ready?"Family participation complete":"Not ready for hearing progression"}</p></>}</article>)}
   {appealIds.length===0?<p className="rounded-xl bg-white p-4 text-sm">No family participants have been registered yet.</p>:null}
  </section>
  <section className="space-y-3"><h2 className="text-lg font-semibold">Objection review queue</h2>
   {responseRows.map((r)=>{const p=pMap.get(r.participant_id);const files=attachmentMap.get(r.id)??[];return <article key={r.id} className="space-y-2 rounded-xl bg-white p-5">
    <p className="text-xs uppercase tracking-wide text-stone-500">{r.review_status==="pending"?"Awaiting independent review":r.review_status==="resolved"?"Resolved":"Not upheld"}</p>
    <h3 className="font-semibold">Appeal {p?.appeal_id??"Unavailable"}</h3><p className="text-sm">Person record: {p?.person_id??"Unavailable"} · Relationship: {p?.relationship??"—"}</p>
    <p className="whitespace-pre-wrap text-sm">{r.statement}</p><div className="rounded-lg bg-stone-50 p-3 text-sm"><span className="font-semibold">Evidence reference:</span> {r.evidence_reference}</div>
    {files.length?<div className="space-y-1 rounded-lg border p-3"><p className="text-sm font-semibold">Supporting files</p>{files.map((a)=><p key={a.id} className="text-sm"><a className="underline" href={linkMap.get(a.id)??"#"}>{a.original_file_name}</a> · {Math.ceil(a.size_bytes/1024)} KB</p>)}</div>:null}
    {r.review_note?<p className="text-sm">Review note: {r.review_note}</p>:null}
    {r.review_status==="pending"?<form action={objectionReviewAction} className="space-y-2"><input type="hidden" name="response_id" value={r.id}/><label className="block text-sm font-medium">Independent review outcome<select name="decision" className="mt-1 w-full rounded border p-2"><option value="resolved">Resolved — action or agreement recorded</option><option value="not_upheld">Not upheld</option></select></label><label className="block text-sm font-medium">Reason and resolution record<textarea required minLength={10} maxLength={4000} name="note" rows={3} className="mt-1 w-full rounded border p-2"/></label><button className="rounded-lg bg-green-950 px-4 py-2 text-sm font-semibold text-white">Record independent review</button></form>:null}
   </article>})}
   {responseRows.length===0?<p className="rounded-xl bg-white p-4 text-sm">No objections have been submitted.</p>:null}
  </section>
 </div></main>;
}
