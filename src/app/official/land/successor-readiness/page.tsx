import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { successorReviewAction } from "./actions";

type SuccessorProposal={appeal_id:string;allocation_id:string};
type SuccessorEvidenceReview={appeal_id:string;evidence_reference:string;relationship_assessment:string;eligibility_assessment:string;decision:string|null;decision_reason:string|null;submitted_by:string};
type SuccessorReadinessRow={appeal_id:string;proposed_person_id:string|null;person_status:string|null;verified_self_link:boolean;relationship_recorded:boolean;reconciliation:string};

export default async function SuccessorReadiness({searchParams}:{searchParams:Promise<{status?:string}>}) {
 const access=await verifyOfficialAccess();
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin") redirect("/official-access");
 const db=await createClient(), a=access.membership.authority_id;
 const [proposals,reviews]=await Promise.all([
 db.schema("makgotla").from("appeal_execution_authorisations").select("appeal_id,allocation_id").eq("authority_id",a).eq("proposed_action","holder_change").limit(1000),
 db.schema("makgotla").from("successor_evidence_reviews").select("*").eq("authority_id",a).limit(1000)]);
 const status=(await searchParams).status;
 const proposalRows=(proposals.data??[]) as SuccessorProposal[];
 const reviewRows=(reviews.data??[]) as SuccessorEvidenceReview[];
 const checks=await Promise.all(proposalRows.map(async p=>{
 const result=await db.schema("makgotla").rpc("appeal_successor_readiness",{v:p.appeal_id});
 return {id:p.appeal_id,allocation:p.allocation_id,rows:result.data as SuccessorReadinessRow[]|null,error:result.error};
 }));
 return <main className="min-h-screen bg-[#f7f6f1] p-5"><div className="mx-auto max-w-4xl space-y-4">
 <Link href="/official/land/holder-reconciliation">← Holder reconciliation</Link>
 <h1 className="text-2xl font-semibold">Successor evidence and readiness</h1>
 <Link href="/official/land/successor-participation">Beneficiary participation →</Link>
 <p>Review evidence and eligibility assessments independently. Approval does not establish legal entitlement or change land records.</p>
 {status?<p role="status">{status==="saved"?"Review saved.":"Unable to save. Check prerequisites and permissions."}</p>:null}
 {proposals.error||reviews.error?<p role="alert">Unable to load review records.</p>:null}
 {!proposals.error&&checks.length===0?<p>No holder-change proposals found.</p>:null}
 {checks.map(c=>{const review=reviewRows.find(r=>r.appeal_id===c.id);return <section key={c.id} className="space-y-3 rounded-xl bg-white p-5">
 <h2 className="font-semibold">Appeal {c.id}</h2><p>Allocation: {c.allocation}</p>
 {c.error?<p role="alert">Readiness check unavailable.</p>:(c.rows??[]).map(r=><div key={r.appeal_id}>
 <p>Proposed person: {r.proposed_person_id??"Not linked"}</p><p>Person status: {r.person_status??"Not found"}</p>
 <p>Verified self-account link: {r.verified_self_link?"Recorded":"Not recorded"}</p>
 <p>Relationship description: {r.relationship_recorded?"Recorded":"Not recorded"}</p><p>Reconciliation: {r.reconciliation}</p>
 </div>)}
 {review?<div className="space-y-2">
 <p>Evidence reference: {review.evidence_reference}</p><p>Relationship assessment: {review.relationship_assessment}</p>
 <p>Eligibility assessment: {review.eligibility_assessment}</p><p>Decision: {review.decision??"Awaiting independent review"}</p>
 {review.decision_reason?<p>Reason: {review.decision_reason}</p>:null}
 {!review.decision&&review.submitted_by!==access.user.id?<form action={successorReviewAction} className="space-y-2">
 <input type="hidden" name="id" value={c.id}/><input type="hidden" name="mode" value="decide"/>
 <label className="block">Decision<select name="outcome" className="w-full rounded border p-2"><option value="approved">Approve assessment</option><option value="rejected">Reject assessment</option></select></label>
 <label className="block">Reasons<textarea name="reason" required minLength={10} maxLength={4000} className="w-full rounded border p-2"/></label>
 <button className="rounded bg-forest-950 px-4 py-2 text-white">Record independent decision</button></form>:null}
 </div>:!reviews.error&&(c.rows??[]).some(r=>r.verified_self_link&&r.relationship_recorded)?<form action={successorReviewAction} className="space-y-2">
 <input type="hidden" name="id" value={c.id}/><input type="hidden" name="mode" value="submit"/>
 <label className="block">Evidence reference<textarea name="evidence" required minLength={10} maxLength={4000} className="w-full rounded border p-2"/></label>
 <label className="block">Relationship assessment<textarea name="relationship" required minLength={10} maxLength={4000} className="w-full rounded border p-2"/></label>
 <label className="block">Eligibility assessment<textarea name="eligibility" required minLength={10} maxLength={4000} className="w-full rounded border p-2"/></label>
 <button className="rounded bg-forest-950 px-4 py-2 text-white">Submit for independent review</button></form>:null}
 </section>})}
 <p className="text-sm">Account links and relationship descriptions are not proof of kinship or legal entitlement. Assess evidence before approving.</p>
 </div></main>;
}
