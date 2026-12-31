import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { implementationAction, setImplementationDeadline } from "./actions";
export default async function Implementation({searchParams}:{searchParams:Promise<{status?:string}>}){
 const access=await verifyOfficialAccess();
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official-access");
 const db=await createClient(),a=access.membership.authority_id;
 const [ar,pr,rr]=await Promise.all([
 db.schema("makgotla").from("succession_decision_appeals").select("id,outcome,reasons,decided_by").eq("authority_id",a).eq("status","decided").limit(1000),
 db.schema("makgotla").from("appeal_decision_publications").select("appeal_id").eq("authority_id",a).limit(1000),
 db.schema("makgotla").from("appeal_implementation_records").select("*").eq("authority_id",a).limit(1000)]);
 const status=(await searchParams).status;
 return <main className="min-h-screen bg-[#f7f6f1] p-5"><div className="mx-auto max-w-4xl space-y-4">
 <Link href="/official/land/appeals">← Decision appeals</Link>
 <h1 className="text-2xl font-semibold">Appeal implementation register</h1>
 <div className="flex flex-wrap gap-3"><Link href="/official/land/appeal-execution">Execution authorisation →</Link><Link href="/official/land/appeal-timeline">Appeal lifecycle timeline →</Link></div>
 <p>Record an implementation plan and independent completion confirmation. This register does not automatically change land allocations or legal rights.</p>
 {status?<p role="status">{status==="saved"?"Implementation record saved.":"Unable to save. Check permissions and details."}</p>:null}
 {ar.error||pr.error||rr.error?<p role="alert">Unable to load implementation records.</p>:null}
 {(ar.data??[]).filter(x=>(pr.data??[]).some(p=>p.appeal_id===x.id)).map(x=>{
 const r=(rr.data??[]).find(y=>y.appeal_id===x.id);
 return <section key={x.id} className="space-y-3 rounded-xl bg-white p-5"><h2 className="font-semibold">Appeal {x.id}</h2><p>Outcome: {x.outcome}</p><p>{x.reasons}</p>
 {r?<><p>Allocation: {r.allocation_id}</p><p>Status: {r.status}</p><p>Plan: {r.plan}</p><p>Implementation deadline: {r.due_at?new Date(r.due_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"}):"Not set"}{r.due_at&&r.status!=="recorded"&&new Date(r.due_at)<new Date()?" · OVERDUE":""}</p><form action={setImplementationDeadline} className="space-y-2"><input type="hidden" name="id" value={x.id}/><label className="block">Implementation deadline (South African time)<input type="datetime-local" name="due" required className="w-full rounded border p-2"/></label><button className="rounded border px-3 py-2">Set / update deadline</button></form>{r.completion_note?<p>Completion: {r.completion_note}</p>:null}</>:null}
 {!r&&x.decided_by!==access.user.id?<form action={implementationAction} className="space-y-2"><input type="hidden" name="id" value={x.id}/><input type="hidden" name="mode" value="plan"/><label className="block">Implementation plan<textarea name="note" required minLength={10} maxLength={4000} className="w-full rounded border p-2"/></label><button className="rounded bg-forest-950 px-4 py-2 text-white">Save plan</button></form>:null}
 {r?.status==="planned"&&r.planned_by!==access.user.id?<form action={implementationAction} className="space-y-2"><input type="hidden" name="id" value={x.id}/><input type="hidden" name="mode" value="record"/><label className="block">Completion evidence and confirmation<textarea name="note" required minLength={10} maxLength={4000} className="w-full rounded border p-2"/></label><button className="rounded bg-forest-950 px-4 py-2 text-white">Record completion</button></form>:null}
 </section>})}
 </div></main>;
}
