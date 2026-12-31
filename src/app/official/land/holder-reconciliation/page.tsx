import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

type HolderCheck={appeal_id:string;allocation_id:string;request_id:string|null;proposed_person_id:string|null;current_holder_person_id:string|null;request_status:string|null;check_result:string};
export default async function HolderReconciliation(){
 const access=await verifyOfficialAccess();
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin") redirect("/official-access");
 const db=await createClient();
 const {data,error}=await db.schema("makgotla").from("appeal_execution_authorisations").select("appeal_id,allocation_id").eq("authority_id",access.membership.authority_id).eq("proposed_action","holder_change").limit(1000);
 const proposals=(data??[]) as {appeal_id:string;allocation_id:string}[];
 const checks=await Promise.all(proposals.map(async r=>{const x=await db.schema("makgotla").rpc("appeal_holder_execution_check",{v:r.appeal_id});return {id:r.appeal_id,rows:x.data as HolderCheck[]|null,error:x.error};}));
 return <main className="min-h-screen bg-[#f7f6f1] p-5"><div className="mx-auto max-w-4xl space-y-4">
 <Link href="/official/land/appeal-execution">← Execution authorisation</Link>
 <h1 className="text-2xl font-semibold">Holder execution reconciliation</h1>
 <Link href="/official/land/successor-readiness">Review successor readiness →</Link>
 <p>Read-only checks against the original change request and allocation history. This page does not change land records or certify a successor.</p>
 {error?<p role="alert">Unable to load authorisations.</p>:null}
 {!error&&checks.length===0?<p>No holder-change proposals found.</p>:null}
 {checks.map(c=><section key={c.id} className="space-y-2 rounded-xl bg-white p-5">
 <h2 className="font-semibold">Appeal {c.id}</h2>
 {c.error?<p role="alert">Check unavailable.</p>:(c.rows??[]).map(r=><div key={r.appeal_id}>
 <p>Allocation: {r.allocation_id}</p><p>Request: {r.request_id??"Not linked"}</p>
 <p>Proposed person: {r.proposed_person_id??"Not linked"}</p><p>Current holder: {r.current_holder_person_id??"Not recorded"}</p>
 <p>Request status: {r.request_status??"Unknown"}</p><p>Reconciliation: {r.check_result}</p>
 </div>)}
 </section>)}
 </div></main>;
}
