import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { familyResponseAction } from "./actions";
import { uploadFamilyObjectionEvidence } from "./evidence-actions";

type FamilyInvitation={participant_id:string;appeal_id:string;relationship:string;response:string|null;statement:string|null;evidence_reference:string|null;review_status:string|null;review_note:string|null};
type FamilyResponse={id:string;participant_id:string};
type FamilyAttachment={id:string;response_id:string;original_file_name:string;mime_type:string;size_bytes:number;storage_path:string};

export default async function FamilySuccessionInvitations({searchParams}:{searchParams:Promise<{status?:string}>}) {
 const db=await createClient();
 const {data:{user}}=await db.auth.getUser();
 if(!user) redirect("/login");
 const {data,error}=await db.schema("makgotla").rpc("my_succession_family_invitations");
 const status=(await searchParams).status;
 const invitations=(data??[]) as FamilyInvitation[];
 const participantIds=invitations.map((r)=>r.participant_id);
 const {data:responses}=participantIds.length
  ? await db.schema("makgotla").from("succession_family_responses").select("id,participant_id").eq("user_id",user.id).in("participant_id",participantIds)
  : {data:[] as FamilyResponse[]};
 const responseRows=(responses??[]) as FamilyResponse[];
 const responseIds=responseRows.map((r)=>r.id);
 const {data:attachments}=responseIds.length
  ? await db.schema("makgotla").from("succession_family_response_attachments").select("id,response_id,original_file_name,mime_type,size_bytes,storage_path").eq("upload_status","available").in("response_id",responseIds)
  : {data:[] as FamilyAttachment[]};
 const attachmentRows=(attachments??[]) as FamilyAttachment[];
 const attachmentLinks=await Promise.all(attachmentRows.map(async(a)=>{
  const {data:link}=await db.storage.from("makgotla-land-evidence").createSignedUrl(a.storage_path,300);
  return [a.id,link?.signedUrl??null] as const;
 }));
 const linkMap=new Map(attachmentLinks);
 const attachmentMap=new Map<string,FamilyAttachment[]>();
 for(const a of attachmentRows) attachmentMap.set(a.response_id,[...(attachmentMap.get(a.response_id)??[]),a]);
 const responseMap=new Map(responseRows.map((r)=>[r.participant_id,r.id]));
 return <main className="min-h-screen bg-[#f7f6f1] p-5"><div className="mx-auto max-w-3xl space-y-4">
  <Link href="/">← Portal home</Link>
  <h1 className="text-2xl font-semibold">Family succession participation</h1>
  <p className="text-sm text-stone-600">These invitations are shown only where your Makgotla account is verified as the person&apos;s own account. A response records your position; it does not determine inheritance or land rights.</p>
  {status?<p role="status">{status==="saved"?"Your response has been recorded.":status==="upload-saved"?"Your supporting document has been securely uploaded.":status==="upload-error"?"The upload could not be completed. Use a PDF, JPG or PNG file under 9 MB and try again.":"We could not record the response. Check the details or contact the authority."}</p>:null}
  {error?<p role="alert">Unable to load family invitations.</p>:null}
  {!error&&(data??[]).length===0?<section className="rounded-xl bg-white p-5">There are no verified family participation invitations linked to this account.</section>:null}
  {invitations.map((r)=>{
   const responseId=responseMap.get(r.participant_id) as string|undefined;
   const files=responseId?attachmentMap.get(responseId)??[]:[];
   return <section key={r.participant_id} className="space-y-3 rounded-xl bg-white p-5 shadow-sm">
    <div><p className="text-xs uppercase tracking-wide text-stone-500">Succession appeal</p><h2 className="font-semibold">{r.appeal_id}</h2></div>
    <p><span className="font-medium">Recorded relationship:</span> {r.relationship}</p>
    {r.response?<div className="rounded-lg bg-stone-50 p-3">
     <p className="font-semibold capitalize">Response: {r.response.replace("_"," ")}</p><p className="mt-1 whitespace-pre-wrap text-sm">{r.statement}</p>
     {r.evidence_reference?<p className="mt-2 text-sm">Evidence reference: {r.evidence_reference}</p>:null}
     {r.response==="objects"?<p className="mt-2 text-sm">Objection review: {r.review_status==="pending"?"Awaiting independent review":r.review_status==="resolved"?"Resolved":r.review_status==="not_upheld"?"Reviewed — not upheld":"Not required"}</p>:null}
     {r.review_note?<p className="mt-2 text-sm">Review note: {r.review_note}</p>:null}
    </div>:<form action={familyResponseAction} className="space-y-3">
     <input type="hidden" name="participant_id" value={r.participant_id}/>
     <label className="block text-sm font-medium">Your response<select name="response" required className="mt-1 w-full rounded-lg border border-stone-300 p-2"><option value="consents">I consent / have no objection</option><option value="objects">I formally object</option><option value="no_position">I have no position to record</option></select></label>
     <label className="block text-sm font-medium">Statement<textarea name="statement" required minLength={10} maxLength={4000} rows={4} className="mt-1 w-full rounded-lg border border-stone-300 p-2" placeholder="Explain your position. This statement will form part of the succession record."/></label>
     <label className="block text-sm font-medium">Evidence reference or supporting information <span className="font-normal text-stone-500">(required for an objection)</span><textarea name="evidence_reference" maxLength={2000} rows={2} className="mt-1 w-full rounded-lg border border-stone-300 p-2" placeholder="Document reference, record location, or explanation of supporting evidence."/></label>
     <button className="rounded-lg bg-green-950 px-4 py-2.5 text-sm font-semibold text-white">Submit family response</button>
    </form>}
    {r.response==="objects"&&responseId?<div className="space-y-2 border-t border-stone-200 pt-3">
     <h3 className="text-sm font-semibold">Supporting documents</h3>
     {files.map((a)=><p key={a.id} className="text-sm"><a className="underline" href={linkMap.get(a.id)??"#"}>{a.original_file_name}</a> <span className="text-stone-500">({Math.ceil(a.size_bytes/1024)} KB)</span></p>)}
     {r.review_status==="pending"?<form action={uploadFamilyObjectionEvidence} encType="multipart/form-data" className="space-y-2">
      <input type="hidden" name="response_id" value={responseId}/>
      <label className="block text-sm">Upload PDF, JPG or PNG (maximum 9 MB)<input name="file" type="file" accept="application/pdf,image/jpeg,image/png" required className="mt-1 block w-full text-sm"/></label>
      <button className="rounded-lg border border-stone-300 px-3 py-2 text-sm font-semibold">Upload supporting document</button>
     </form>:null}
    </div>:null}
   </section>;
  })}
 </div></main>;
}
