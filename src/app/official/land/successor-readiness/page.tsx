import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

export default async function SuccessorReadiness() {
 const access=await verifyOfficialAccess();
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin") redirect("/official-access");
 const db=await createClient();
 const {data,error}=await db.schema("makgotla").from("appeal_execution_authorisations").select("appeal_id,allocation_id").eq("authority_id",access.membership.authority_id).eq("proposed_action","holder_change").limit(1000);
 const checks=await Promise.all((data??[]).map(async r=>{
  const result=await db.schema("makgotla").rpc("appeal_successor_readiness",{v:r.appeal_id});
  return {id:r.appeal_id,allocation:r.allocation_id,rows:result.data,error:result.error};
 }));
 return <main className="min-h-screen bg-[#f7f6f1] p-5"><div className="mx-auto max-w-4xl space-y-4">
 <Link href="/official/land/holder-reconciliation">← Holder reconciliation</Link>
 <h1 className="text-2xl font-semibold">Successor readiness review</h1>
 <p>Read-only indicators for holder-change proposals. A verified account link is not proof of family relationship or legal entitlement.</p>
 {error?<p role="alert">Unable to load proposals.</p>:null}
 {!error&&checks.length===0?<p>No holder-change proposals found.</p>:null}
 {checks.map(c=><section key={c.id} className="space-y-2 rounded-xl bg-white p-5">
 <h2 className="font-semibold">Appeal {c.id}</h2><p>Allocation: {c.allocation}</p>
 {c.error?<p role="alert">Readiness check unavailable.</p>:(c.rows??[]).map(r=><div key={r.appeal_id} className="space-y-1">
 <p>Proposed person: {r.proposed_person_id??"Not linked"}</p>
 <p>Person status: {r.person_status??"Not found"}</p>
 <p>Verified self-account link: {r.verified_self_link?"Recorded":"Not recorded"}</p>
 <p>Relationship description: {r.relationship_recorded?"Recorded":"Not recorded"}</p>
 <p>Reconciliation: {r.reconciliation}</p>
 </div>)}
 </section>)}
 <p className="text-sm">Relationship evidence, independent beneficiary approval and legal eligibility still require review. No land records are changed here.</p>
 </div></main>;
}
