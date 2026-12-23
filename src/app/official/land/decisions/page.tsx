import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { saveDecision } from "./actions";
type Hearing={id:string;hearing_reference:string;hearing_status:string};
type Decision={id:string;hearing_id:string;finding:string;decision:string;reasons:string;evidence_ids:string[];status:string};
type Evidence={id:string;hearing_id:string|null;change_request_id:string;evidence_reference:string;review_status:string};
type FullHearing=Hearing & {change_request_id:string};
type History={id:number;decision_id:string;event:string;occurred_at:string;actor_id:string};
const field="w-full rounded-lg border border-stone-300 bg-white p-3 text-sm";
export default async function Decisions({searchParams}:{searchParams:Promise<{status?:string}>}){
 const access=await verifyOfficialAccess();
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official-access");
 const db=await createClient(), a=access.membership.authority_id;
 const [hr,dr,er,tr]=await Promise.all([
 db.schema("makgotla").from("land_succession_hearings").select("id,hearing_reference,hearing_status,change_request_id").eq("authority_id",a).eq("hearing_status","held").limit(1000),
 db.schema("makgotla").from("succession_hearing_decisions").select("id,hearing_id,finding,decision,reasons,evidence_ids,status").eq("authority_id",a).limit(1000),
 db.schema("makgotla").from("land_succession_evidence").select("id,hearing_id,change_request_id,evidence_reference,review_status").eq("authority_id",a).eq("review_status","verified").limit(3000),
 db.schema("makgotla").from("succession_decision_history").select("id,decision_id,event,occurred_at,actor_id").eq("authority_id",a).order("occurred_at",{ascending:false}).limit(3000)
 ]);
 const hearings=(hr.data??[]) as FullHearing[], decisions=(dr.data??[]) as Decision[], evidence=(er.data??[]) as Evidence[], history=(tr.data??[]) as History[];
 const status=(await searchParams).status;
 return <main className="min-h-screen bg-cream-50 p-5"><div className="mx-auto max-w-4xl space-y-5">
 <Link href="/official/land" className="text-sm font-semibold text-forest-800">← Land administration</Link>
 <Link href="/official/land/appeals" className="inline-block font-semibold text-forest-800">Manage decision appeals →</Link>
 <h1 className="text-2xl font-semibold text-forest-950">Formal hearing decisions</h1>
 <p className="text-sm text-stone-600">Record findings for held hearings. Save a draft before publishing. Published decisions cannot be edited here.</p>
 {status?<p role="status" className="rounded-lg bg-white p-3 text-sm">{status==="saved"?"Draft saved.":status==="published"?"Decision published to hearing participants.":"Decision could not be saved. Check the details and evidence."}</p>:null}
 {[hr,dr,er,tr].some(x=>x.error)?<p role="alert">Some records could not be loaded. Refresh before proceeding.</p>:null}
 {hearings.length===0?<p>No held hearings available.</p>:hearings.map(h=>{
 const d=decisions.find(x=>x.hearing_id===h.id), items=evidence.filter(e=>e.change_request_id===h.change_request_id&&(!e.hearing_id||e.hearing_id===h.id));
 return <section key={h.id} className="space-y-3 rounded-xl border border-stone-200 bg-white p-5">
 <h2 className="text-lg font-semibold">{h.hearing_reference} · {d?.status??"No decision"}</h2>
 {d?.status==="published"?<div className="space-y-2"><p><b>Finding:</b> {d.finding}</p><p><b>Decision:</b> {d.decision}</p><p><b>Reasons:</b> {d.reasons}</p></div>:
 <form action={saveDecision} className="space-y-3">
 <input type="hidden" name="hearingId" value={h.id}/>
 {(["finding","decision","reasons"] as const).map(k=><label key={k} className="block text-sm font-medium capitalize">{k}<textarea name={k} required minLength={2} maxLength={4000} defaultValue={d?.[k]??""} rows={3} className={field}/></label>)}
 <fieldset><legend className="text-sm font-medium">Verified evidence supporting the finding</legend>
 {items.length?items.map(e=><label key={e.id} className="block text-sm"><input type="checkbox" name="evidence" value={e.id} defaultChecked={d?.evidence_ids.includes(e.id)}/> {e.evidence_reference}</label>):<p className="text-sm text-stone-500">No verified evidence available.</p>}</fieldset>
 <button name="publish" value="no" className="rounded-lg bg-forest-950 px-4 py-2 text-white">Save draft</button>
 {d?<button name="publish" value="yes" className="ml-2 rounded-lg border border-forest-800 px-4 py-2">Publish saved draft</button>:null}
 <p className="text-xs text-stone-600">Save changes first. Publishing requires the form to match the saved draft and notifies recorded participants.</p>
 </form>}
 {history.filter(t=>t.decision_id===d?.id).map(t=><p key={t.id} className="text-xs text-stone-500">{t.event} · {new Date(t.occurred_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})} · {t.actor_id}</p>)}
 </section>})}
 </div></main>;
}
