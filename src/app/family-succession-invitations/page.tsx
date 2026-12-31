import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { familyResponseAction } from "./actions";
export default async function FamilySuccessionInvitations({searchParams}:{searchParams:Promise<{status?:string}>}) {
 const db=await createClient();
 const {data:{user}}=await db.auth.getUser();
 if(!user) redirect("/login");
 const {data,error}=await db.schema("makgotla").rpc("my_succession_family_invitations");
 const status=(await searchParams).status;
 return <main className="min-h-screen bg-[#f7f6f1] p-5"><div className="mx-auto max-w-3xl space-y-4">
  <Link href="/">← Portal home</Link>
  <h1 className="text-2xl font-semibold">Family succession participation</h1>
  <p className="text-sm text-stone-600">These invitations are shown only where your Makgotla account is verified as the person’s own account. A response records your position; it does not determine inheritance or land rights.</p>
  {status?<p role="status">{status==="saved"?"Your response has been recorded.":"We could not record the response. Check the details or contact the authority."}</p>:null}
  {error?<p role="alert">Unable to load family invitations.</p>:null}
  {!error&&(data??[]).length===0?<section className="rounded-xl bg-white p-5">There are no verified family participation invitations linked to this account.</section>:null}
  {(data??[]).map((r:any)=><section key={r.participant_id} className="space-y-3 rounded-xl bg-white p-5 shadow-sm">
   <div><p className="text-xs uppercase tracking-wide text-stone-500">Succession appeal</p><h2 className="font-semibold">{r.appeal_id}</h2></div>
   <p><span className="font-medium">Recorded relationship:</span> {r.relationship}</p>
   {r.response?<div className="rounded-lg bg-stone-50 p-3"><p className="font-semibold capitalize">Response: {r.response.replace("_"," ")}</p><p className="mt-1 whitespace-pre-wrap text-sm">{r.statement}</p>{r.evidence_reference?<p className="mt-2 text-sm">Evidence reference: {r.evidence_reference}</p>:null}{r.response==="objects"?<p className="mt-2 text-sm">Objection review: {r.review_status==="pending"?"Awaiting independent review":r.review_status==="resolved"?"Resolved":r.review_status==="not_upheld"?"Reviewed — not upheld":"Not required"}</p>:null}{r.review_note?<p className="mt-2 text-sm">Review note: {r.review_note}</p>:null}</div>
   :<form action={familyResponseAction} className="space-y-3">
    <input type="hidden" name="participant_id" value={r.participant_id}/>
    <label className="block text-sm font-medium">Your response<select name="response" required className="mt-1 w-full rounded-lg border border-stone-300 p-2"><option value="consents">I consent / have no objection</option><option value="objects">I formally object</option><option value="no_position">I have no position to record</option></select></label>
    <label className="block text-sm font-medium">Statement<textarea name="statement" required minLength={10} maxLength={4000} rows={4} className="mt-1 w-full rounded-lg border border-stone-300 p-2" placeholder="Explain your position. This statement will form part of the succession record."/></label>
    <label className="block text-sm font-medium">Evidence reference or supporting information <span className="font-normal text-stone-500">(required for an objection)</span><textarea name="evidence_reference" maxLength={2000} rows={2} className="mt-1 w-full rounded-lg border border-stone-300 p-2" placeholder="Document reference, record location, or explanation of supporting evidence."/></label>
    <button className="rounded-lg bg-green-950 px-4 py-2.5 text-sm font-semibold text-white">Submit family response</button>
   </form>}
  </section>)}
 </div></main>;
}
