import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { publishDecision } from "./actions";
export default async function Publication({searchParams}:{searchParams:Promise<{status?:string}>}){
 const access=await verifyOfficialAccess();
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official-access");
 const db=await createClient(), a=access.membership.authority_id;
 const [ar,pr]=await Promise.all([
 db.schema("makgotla").from("succession_decision_appeals").select("id,outcome,reasons,decided_by").eq("authority_id",a).eq("status","decided").limit(1000),
 db.schema("makgotla").from("appeal_decision_publications").select("appeal_id,published_at,acknowledged_at").eq("authority_id",a).limit(1000)]);
 const status=(await searchParams).status;
 return <main className="min-h-screen bg-[#f7f6f1] p-5"><div className="mx-auto max-w-4xl space-y-5">
 <Link href="/official/land/appeals">← Decision appeals</Link>
 <h1 className="text-2xl font-semibold">Appeal decision publication</h1>
 <p>Publish a formal notice after adjudication. The publisher must be a different authority administrator from the adjudicator. Existing outcomes may already be visible in the succession inbox.</p>
 {status?<p role="status">{status==="published"?"Decision published.":"Publication failed. Check permissions and details."}</p>:null}
 {ar.error||pr.error?<p role="alert">Unable to load publication records.</p>:null}
 {(ar.data??[]).map(a=>{const p=(pr.data??[]).find(x=>x.appeal_id===a.id);return <section key={a.id} className="space-y-3 rounded-xl bg-white p-5">
 <h2 className="font-semibold">Appeal {a.id}</h2><p>Outcome: {a.outcome}</p><p>{a.reasons}</p>
 {p?<><p>Published: {new Date(p.published_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})}</p><p>{p.acknowledged_at?"Acknowledged":"Awaiting acknowledgement"}</p></>:a.decided_by===access.user.id?<p>Another administrator must publish this decision.</p>:<form action={publishDecision} className="space-y-2"><input type="hidden" name="id" value={a.id}/><label className="block">Publication note<textarea name="note" required minLength={10} maxLength={2000} className="mt-1 w-full rounded border p-2"/></label><button className="rounded bg-forest-950 px-4 py-2 text-white">Publish formal notice</button></form>}
 </section>})}
 </div></main>;
}
