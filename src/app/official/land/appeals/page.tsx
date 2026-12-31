import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
type Appeal={id:string;case_reference:string;decision_id:string;person_id:string;grounds:string;evidence_statement:string;status:string;outcome:string|null;reasons:string|null;submitted_at:string};
export default async function Appeals({searchParams}:{searchParams:Promise<{status?:string}>}){
 const access=await verifyOfficialAccess();if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official-access");
 const db=await createClient();const {data,error}=await db.schema("makgotla").from("succession_decision_appeals").select("id,case_reference,decision_id,person_id,grounds,evidence_statement,status,outcome,reasons,submitted_at").eq("authority_id",access.membership.authority_id).order("submitted_at",{ascending:false}).limit(1000);
 const status=(await searchParams).status;
 return <main className="min-h-screen bg-[#f7f6f1] p-5"><div className="mx-auto max-w-4xl space-y-5">
 <Link href="/official/land" className="text-sm font-semibold text-forest-800">← Land administration</Link>
 <h1 className="text-2xl font-semibold text-forest-950">Decision appeals</h1>
 <Link href="/official/land/appeal-hearings" className="font-semibold text-forest-800">Manage appeal hearings →</Link>
 <Link href="/official/land/appeal-implementation" className="font-semibold text-forest-800">Implementation register →</Link>
 <Link href="/official/land/appeal-publication" className="font-semibold text-forest-800">Publish appeal decisions →</Link>
 <p className="text-sm text-stone-600">Record outcomes through the assigned reviewer in the hearing workspace.</p>
 {status?<p role="status">{status==="decided"?"Appeal outcome recorded.":"Unable to record outcome. Check the details and independent reviewer requirement."}</p>:null}
 {error?<p role="alert">Appeals could not be loaded.</p>:null}
 {(data??[]).length===0?<p>No appeals recorded.</p>:(data as Appeal[]).map(a=><section key={a.id} className="space-y-3 rounded-xl bg-white p-5">
 <h2 className="font-semibold">Appeal {a.case_reference} · {a.status}</h2><Link className="text-sm font-semibold text-forest-800 underline" href={"/official/land/appeal-record?appeal="+a.id}>Open case report →</Link><p className="text-xs text-stone-500">Decision {a.decision_id} · Person {a.person_id}</p>
 <p><b>Grounds:</b> {a.grounds}</p><p><b>Evidence statement:</b> {a.evidence_statement||"None"}</p>
 {a.status==="decided"?<><p>Outcome: {a.outcome}</p><p>Reasons: {a.reasons}</p></>:<p>Use the hearing workspace to adjudicate this appeal.</p>}
 </section>)}</div></main>;
}