import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { submitAppeal, respondToHearing, submitHearingEvidence } from "./actions";
type Eligible={decision_id:string;person_id:string;hearing_reference:string;published_at:string};
type Appeal={id:string;decision_id:string;person_id:string;status:string;outcome:string|null;reasons:string|null;submitted_at:string};
export default async function Appeals({searchParams}:{searchParams:Promise<{status?:string}>}){
 const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");
 const [er,ar]=await Promise.all([db.schema("makgotla").rpc("my_appealable_decisions"),db.schema("makgotla").from("succession_decision_appeals").select("id,decision_id,person_id,status,outcome,reasons,submitted_at")]);
 const hr=await db.schema("makgotla").rpc("my_appeal_hearings");
 const pr=await db.schema("makgotla").rpc("my_appeal_participation");
 const participation=(pr.data??[]) as {appeal_id:string;response:string|null;attendance:string|null}[];
 const evidenceResult=await db.schema("makgotla").rpc("appeal_evidence_register");
 const evidence=(evidenceResult.data??[]) as {id:string;appeal_id:string;statement:string;reference:string;review_status:string|null;review_notes:string|null}[];
 const schedules=(hr.data??[]) as {appeal_id:string;scheduled_at:string;venue:string;status:string}[];
 const eligible=(er.data??[]) as Eligible[], appeals=(ar.data??[]) as Appeal[], status=(await searchParams).status;
 return <main className="min-h-screen bg-[#f7f6f1] p-5"><div className="mx-auto max-w-3xl space-y-5">
 <Link href="/community/services/succession-inbox" className="text-sm font-semibold text-forest-800">← Succession inbox</Link>
 <h1 className="text-2xl font-semibold text-forest-950">Succession decision appeals</h1>
 <Link href="/community/services/appeal-witnesses" className="font-semibold text-forest-800">My witness invitations →</Link>
 <p className="text-sm text-stone-600">Submit an appeal against a published decision for which you are a verified hearing participant. One appeal per participant per decision.</p>
 {status?<p role="status">{status==="evidence"?"Evidence submitted.":status==="response"?"Participation response saved.":status==="submitted"?"Appeal submitted.": "Appeal could not be submitted. Check the details or whether you have already appealed."}</p>:null}
 {er.error||ar.error||hr.error||pr.error||evidenceResult.error?<p role="alert">Appeal records could not be loaded.</p>:null}
 {eligible.length===0?<p>No eligible decisions available.</p>:eligible.map(d=>{const a=appeals.find(x=>x.decision_id===d.decision_id&&x.person_id===d.person_id);return <section key={d.decision_id+d.person_id} className="space-y-3 rounded-xl bg-white p-5">
 <h2 className="font-semibold">{d.hearing_reference}</h2>
 {a?<><p>Status: {a.status}</p>{schedules.filter(h=>h.appeal_id===a.id).map(h=><p key={h.appeal_id}>Hearing: {new Date(h.scheduled_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})} · {h.venue} · {h.status}</p>)}{schedules.some(h=>h.appeal_id===a.id&&h.status==="scheduled"&&new Date(h.scheduled_at).getTime()>Date.now())?<form action={respondToHearing} className="space-y-2"><input type="hidden" name="appeal" value={a.id}/><p>Participation response: {participation.find(p=>p.appeal_id===a.id)?.response??"Pending"}</p><button name="answer" value="accepted" className="rounded bg-forest-950 px-3 py-2 text-white">Accept</button> <button name="answer" value="declined" className="rounded border px-3 py-2">Decline</button></form>:null}<p>Attendance: {participation.find(p=>p.appeal_id===a.id)?.attendance??"Not recorded"}</p>{evidence.filter(e=>e.appeal_id===a.id).map(e=><div key={e.id} className="rounded border p-3"><p>{e.statement}</p><p>Reference: {e.reference||"None"}</p><p>Review: {e.review_status??"Pending"}</p><p>{e.review_notes}</p></div>)}
 {schedules.some(h=>h.appeal_id===a.id&&h.status==="scheduled"&&new Date(h.scheduled_at).getTime()>Date.now())?<form action={submitHearingEvidence} className="space-y-2"><input type="hidden" name="appeal" value={a.id}/><label className="block">Hearing evidence statement<textarea name="statement" required minLength={10} maxLength={4000} className="w-full rounded border p-2"/></label><label className="block">Supporting reference (optional)<input name="reference" maxLength={1000} className="w-full rounded border p-2"/></label><button className="rounded bg-forest-950 px-3 py-2 text-white">Submit evidence</button></form>:null}
 {a.outcome?<p>Outcome: {a.outcome}</p>:null}{a.reasons?<p>Reasons: {a.reasons}</p>:null}</>:<form action={submitAppeal} className="space-y-3">
 <input type="hidden" name="decision" value={d.decision_id}/><input type="hidden" name="person" value={d.person_id}/>
 <label className="block text-sm">Grounds for appeal<textarea name="grounds" required minLength={10} maxLength={4000} rows={4} className="mt-1 w-full rounded border p-2"/></label>
 <label className="block text-sm">Supporting evidence statement (optional)<textarea name="evidence" maxLength={4000} rows={3} className="mt-1 w-full rounded border p-2"/></label>
 <button className="rounded-lg bg-forest-950 px-4 py-2 text-white">Submit appeal</button></form>}
 </section>})}
 </div></main>;
}