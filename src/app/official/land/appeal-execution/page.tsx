import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { receiptAction } from "./receipt-action";
import { executionAction } from "./actions";
export default async function Execution({searchParams}:{searchParams:Promise<{status?:string}>}){
 const access=await verifyOfficialAccess();
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin") redirect("/official-access");
 const db=await createClient(), a=access.membership.authority_id;
 const [records, proposals]=await Promise.all([
 db.schema("makgotla").from("appeal_implementation_records").select("*").eq("authority_id",a).eq("status","recorded").limit(1000),
 db.schema("makgotla").from("appeal_execution_authorisations").select("*").eq("authority_id",a).limit(1000)]);
 const receipts=await db.schema("makgotla").from("appeal_execution_receipts").select("*").eq("authority_id",a).limit(1000);
 const status=(await searchParams).status;
 return <main className="min-h-screen bg-[#f7f6f1] p-5"><div className="mx-auto max-w-4xl space-y-4">
 <Link href="/official/land/appeal-implementation">← Implementation register</Link>
 <h1 className="text-2xl font-semibold">Execution authorisation</h1>
 <div className="flex flex-wrap gap-3"><Link href="/official/land/holder-reconciliation">Holder execution reconciliation →</Link><Link href="/official/land/appeal-timeline">Appeal lifecycle timeline →</Link></div>
 <p>Prepare and independently authorise proposed actions for completed appeal implementation records. Authorisation does not change land rights or allocations.</p>
 {status?<p role="status">{status==="saved"?"Authorisation record saved.":"Unable to save. Check permissions and details."}</p>:null}
 {records.error||proposals.error||receipts.error?<p role="alert">Unable to load execution records.</p>:null}
 {(records.data??[]).map(r=>{const p=(proposals.data??[]).find(x=>x.appeal_id===r.appeal_id);
 return <section key={r.appeal_id} className="space-y-3 rounded-xl bg-white p-5">
 <h2 className="font-semibold">Appeal {r.appeal_id}</h2><p>Allocation: {r.allocation_id}</p><p>Outcome: {r.outcome}</p>
 {p?<><p>Proposed action: {p.proposed_action}</p><p>{p.rationale}</p><p>Status: {p.approved_at?"Authorised":"Awaiting independent approval"}</p>{p.approval_note?<p>{p.approval_note}</p>:null}</>:null}
 {!p&&r.planned_by!==access.user.id?<form action={executionAction} className="space-y-2">
 <input type="hidden" name="id" value={r.appeal_id}/><input type="hidden" name="mode" value="propose"/>
 <label className="block">Proposed action<select name="action" className="w-full rounded border p-2" required><option value="no_change">No change</option><option value="holder_change">Holder change</option><option value="revoke">Revoke allocation</option><option value="refer_back">Refer back</option></select></label>
 <label className="block">Rationale<textarea name="note" required minLength={10} maxLength={4000} className="w-full rounded border p-2"/></label>
 <button className="rounded bg-forest-950 px-4 py-2 text-white">Submit proposal</button></form>:null}
 {p&&!p.approved_at&&p.proposed_by!==access.user.id?<form action={executionAction} className="space-y-2">
 <input type="hidden" name="id" value={r.appeal_id}/><input type="hidden" name="mode" value="approve"/>
 <label className="block">Independent approval reasons<textarea name="note" required minLength={10} maxLength={4000} className="w-full rounded border p-2"/></label>
 <button className="rounded bg-forest-950 px-4 py-2 text-white">Authorise proposal</button></form>:null}
 {p?.approved_at&&((p.proposed_action==="no_change"&&r.outcome==="upheld")||(p.proposed_action==="refer_back"&&r.outcome==="referred_back"))&&p.proposed_by!==access.user.id&&p.approved_by!==access.user.id&&!(receipts.data??[]).some(t=>t.appeal_id===r.appeal_id)?<form action={receiptAction} className="space-y-2">
 <input type="hidden" name="id" value={r.appeal_id}/><label className="block">Execution record<textarea name="note" required minLength={10} maxLength={4000} className="w-full rounded border p-2"/></label><button className="rounded bg-forest-950 px-4 py-2 text-white">Record execution</button></form>:null}
 {(receipts.data??[]).filter(t=>t.appeal_id===r.appeal_id).map(t=><p key={t.appeal_id}>Execution recorded: {t.action} — {t.note}</p>)}
 </section>})}
 </div></main>;
}
