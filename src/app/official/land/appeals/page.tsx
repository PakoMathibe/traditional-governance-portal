import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { decideAppeal } from "./actions";
type Appeal={id:string;decision_id:string;person_id:string;grounds:string;evidence_statement:string;status:string;outcome:string|null;reasons:string|null;submitted_at:string};
export default async function Appeals({searchParams}:{searchParams:Promise<{status?:string}>}){
 const access=await verifyOfficialAccess();if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official-access");
 const db=await createClient();const {data,error}=await db.schema("makgotla").from("succession_decision_appeals").select("id,decision_id,person_id,grounds,evidence_statement,status,outcome,reasons,submitted_at").eq("authority_id",access.membership.authority_id).order("submitted_at",{ascending:false}).limit(1000);
 const status=(await searchParams).status;
 return <main className="min-h-screen bg-[#f7f6f1] p-5"><div className="mx-auto max-w-4xl space-y-5">
 <Link href="/official/land" className="text-sm font-semibold text-forest-800">← Land administration</Link>
 <h1 className="text-2xl font-semibold text-forest-950">Decision appeals</h1>
 <Link href="/official/land/appeal-hearings" className="font-semibold text-forest-800">Manage appeal hearings →</Link>
 <p className="text-sm text-stone-600">An authority administrator other than the original decision publisher must record the appeal outcome.</p>
 {status?<p role="status">{status==="decided"?"Appeal outcome recorded.":"Unable to record outcome. Check the details and independent reviewer requirement."}</p>:null}
 {error?<p role="alert">Appeals could not be loaded.</p>:null}
 {(data??[]).length===0?<p>No appeals recorded.</p>:(data as Appeal[]).map(a=><section key={a.id} className="space-y-3 rounded-xl bg-white p-5">
 <h2 className="font-semibold">Appeal · {a.status}</h2><p className="text-xs text-stone-500">Decision {a.decision_id} · Person {a.person_id}</p>
 <p><b>Grounds:</b> {a.grounds}</p><p><b>Evidence statement:</b> {a.evidence_statement||"None"}</p>
 {a.status==="decided"?<><p>Outcome: {a.outcome}</p><p>Reasons: {a.reasons}</p></>:<form action={decideAppeal} className="space-y-3">
 <input type="hidden" name="id" value={a.id}/><label className="block text-sm">Outcome<select name="outcome" className="mt-1 w-full rounded border p-2"><option value="upheld">Upheld</option><option value="amended">Amended</option><option value="reversed">Reversed</option><option value="referred_back">Referred back</option></select></label>
 <label className="block text-sm">Reasons and any amended terms<textarea name="reasons" required minLength={10} maxLength={4000} rows={4} className="mt-1 w-full rounded border p-2"/></label>
 <button className="rounded-lg bg-forest-950 px-4 py-2 text-white">Record outcome</button></form>}
 </section>)}</div></main>;
}