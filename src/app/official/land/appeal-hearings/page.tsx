import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { manageAppealHearing, reviewHearingEvidence } from "./actions";
type Appeal={id:string;grounds:string;evidence_statement:string;status:string};
type Hearing={id:string;appeal_id:string;reviewer_id:string;scheduled_at:string;venue:string;status:string;minutes:string|null;recommendation:string|null;reasons:string|null};
type Reviewer={user_id:string;role_title:string};
type Check={check_name:string;ready:boolean;detail:string};
export default async function AppealHearings({searchParams}:{searchParams:Promise<{status?:string}>}){
 const access=await verifyOfficialAccess();if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official-access");
 const db=await createClient(),a=access.membership.authority_id;
 const [ar,hr,rr]=await Promise.all([
 db.schema("makgotla").from("succession_decision_appeals").select("id,grounds,evidence_statement,status").eq("authority_id",a).order("submitted_at",{ascending:false}).limit(1000),
 db.schema("makgotla").from("succession_appeal_hearings").select("id,appeal_id,reviewer_id,scheduled_at,venue,status,minutes,recommendation,reasons").eq("authority_id",a).limit(1000),
 db.schema("makgotla").rpc("appeal_reviewer_options")]);
 const appeals=(ar.data??[]) as Appeal[],hearings=(hr.data??[]) as Hearing[],reviewers=(rr.data??[]) as Reviewer[];
 const [pr,evidenceResult]=await Promise.all([db.schema("makgotla").rpc("official_appeal_participation"),db.schema("makgotla").rpc("appeal_evidence_register")]);
 const participation=(pr.data??[]) as {hearing_id:string;response:string|null;attendance:string|null}[];
 const evidence=(evidenceResult.data??[]) as {id:string;hearing_id:string;statement:string;reference:string;review_status:string|null;review_notes:string|null}[];
 const readiness=await Promise.all(hearings.map(async h=>{const r=await db.schema("makgotla").rpc("appeal_readiness",{v:h.id});return {id:h.id,checks:(r.data??[]) as {check_name:string;ready:boolean}[],error:!!r.error};}));
 const convening=await Promise.all(appeals.filter(x=>x.status==="submitted"&&!hearings.some(h=>h.appeal_id===x.id)).map(async x=>{const r=await db.schema("makgotla").rpc("appeal_convening_readiness",{p_appeal_id:x.id});return {id:x.id,checks:(r.data??[]) as Check[],error:!!r.error};}));
 const conveningMap=new Map(convening.map(x=>[x.id,x]));
 const status=(await searchParams).status,field="mt-1 w-full rounded border border-stone-300 p-2";
 return <main className="min-h-screen bg-[#f7f6f1] p-5"><div className="mx-auto max-w-4xl space-y-5">
 <Link href="/official/land/appeals" className="font-semibold text-forest-800">← Decision appeals</Link>
 <h1 className="text-2xl font-semibold text-forest-950">Appeal hearings</h1>
 <div className="flex flex-wrap gap-4 text-sm"><Link href="/official/land/appeal-witnesses" className="font-semibold text-forest-800 underline">Manage witness invitations →</Link><Link href="/official/land/family-register" className="font-semibold text-forest-800 underline">Family register →</Link><Link href="/official/land/family-objections" className="font-semibold text-forest-800 underline">Family objections and readiness →</Link><Link href="/official/land/appeal-notices" className="font-semibold text-forest-800 underline">Hearing notices and proof of service →</Link></div>
 <p className="text-sm text-stone-600">Assign an independent authority administrator and schedule a hearing. Times are South African time. A hearing cannot be convened until verified family participants have responded and every formal objection has an independent review outcome. The database enforces this requirement even if a request bypasses this page.</p>
 {status?<p role="status">{status==="saved"?"Hearing updated.":status==="failed"?"Unable to save. Family readiness, reviewer eligibility or the hearing details may be incomplete.":"Unable to save. Check the details and hearing time."}</p>:null}
 {ar.error||hr.error||rr.error?<p role="alert">Some hearing data could not be loaded.</p>:null}
 {appeals.length===0?<p>No appeals available.</p>:appeals.map(a=>{const h=hearings.find(x=>x.appeal_id===a.id),cr=conveningMap.get(a.id);return <section key={a.id} className="space-y-3 rounded-xl bg-white p-5">
 <h2 className="font-semibold">Appeal {a.id}</h2><p><b>Grounds:</b> {a.grounds}</p><p><b>Evidence statement:</b> {a.evidence_statement||"None"}</p>
 {!h&&a.status==="submitted"?<><section className="space-y-2 rounded-lg border border-stone-200 p-3"><h3 className="font-semibold">Family participation convening checklist</h3>{cr?.error?<p className="text-sm text-red-700">Unable to calculate family readiness. Hearing scheduling is unavailable until the checklist can be verified.</p>:cr?.checks.map(c=><p key={c.check_name} className="text-sm"><span className="font-semibold">{c.ready?"Ready":"Outstanding"}</span> · {c.check_name} — {c.detail}</p>)}<Link href="/official/land/family-register" className="text-sm font-semibold text-forest-800 underline">Open family register</Link></section>
 {cr&&!cr.error&&cr.checks.every(c=>c.ready)?<form action={manageAppealHearing} className="space-y-3">
 <input type="hidden" name="id" value={a.id}/><input type="hidden" name="mode" value="schedule"/>
 <label className="block">Independent reviewer<select name="reviewer" required className={field}><option value="">Select reviewer</option>{reviewers.map(r=><option key={r.user_id} value={r.user_id}>{r.role_title} · {r.user_id}</option>)}</select></label>
 <label className="block">Hearing date and time (SAST)<input type="datetime-local" name="time" required className={field}/></label>
 <label className="block">Venue or meeting location<input name="place" required minLength={2} maxLength={500} className={field}/></label>
 <button className="rounded bg-forest-950 px-4 py-2 text-white">Schedule hearing</button></form>:<p className="text-sm text-amber-800">Scheduling is blocked until all family participation checks are complete.</p>}</>:null}
 {h?<><p>Appellant response: {participation.find(p=>p.hearing_id===h.id)?.response??"Pending"} · Attendance: {participation.find(p=>p.hearing_id===h.id)?.attendance??"Not recorded"}</p>
 {h.status==="scheduled"&&h.reviewer_id===access.user.id?<details><summary className="cursor-pointer font-semibold">Record appellant attendance</summary><form action={manageAppealHearing} className="space-y-2"><input type="hidden" name="id" value={h.id}/><input type="hidden" name="mode" value="attendance"/><select name="attendance" className={field}><option value="present">Present</option><option value="absent">Absent</option><option value="excused">Excused</option></select><button className="rounded bg-forest-950 px-4 py-2 text-white">Save attendance</button></form><p className="text-xs">Available after the scheduled hearing time.</p></details>:null}
 <p>Hearing: {h.status} · {new Date(h.scheduled_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})} · {h.venue}</p><p className="text-xs">Reviewer: {h.reviewer_id}</p>
 {h.status==="scheduled"?<details><summary className="cursor-pointer font-semibold">Reschedule hearing</summary><form action={manageAppealHearing} className="space-y-3"><input type="hidden" name="id" value={h.id}/><input type="hidden" name="mode" value="reschedule"/><label className="block">New date and time (SAST)<input type="datetime-local" name="time" required className={field}/></label><label className="block">New venue<input name="place" required minLength={2} maxLength={500} className={field}/></label><label className="block">Reason for rescheduling<textarea name="reason" required minLength={10} maxLength={2000} className={field}/></label><button className="rounded bg-forest-950 px-4 py-2 text-white">Reschedule</button></form></details>:null}
 {evidence.filter(e=>e.hearing_id===h.id).map(e=><div key={e.id} className="space-y-2 rounded border p-3"><p>{e.statement}</p><p>Reference: {e.reference||"None"}</p><p>Review: {e.review_status??"Pending"}</p><p>{e.review_notes}</p>
 {!e.review_status&&h.status==="scheduled"&&h.reviewer_id===access.user.id?<form action={reviewHearingEvidence} className="space-y-2"><input type="hidden" name="id" value={e.id}/><select name="result" className={field}><option value="verified">Verified</option><option value="inconclusive">Inconclusive</option><option value="not_verified">Not verified</option></select><label className="block">Review notes<textarea name="notes" required minLength={10} maxLength={4000} className={field}/></label><button className="rounded bg-forest-950 px-3 py-2 text-white">Save review</button></form>:null}</div>)}
 {h.status==="scheduled"?<section className="space-y-2 rounded border p-3"><h3 className="font-semibold">Adjudication readiness</h3>{readiness.find(r=>r.id===h.id)?.error?<p>Readiness unavailable.</p>:readiness.find(r=>r.id===h.id)?.checks.map(c=><p key={c.check_name}>{c.ready?"Ready":"Pending"} · {c.check_name}</p>)}</section>:null}
 {h.status==="adjudicated"?<><p>Outcome: {h.recommendation}</p><p>Minutes: {h.minutes}</p><p>Reasons: {h.reasons}</p></>:h.reviewer_id===access.user.id?<form action={manageAppealHearing} className="space-y-3">
 <input type="hidden" name="id" value={h.id}/><input type="hidden" name="mode" value="adjudicate"/>
 <label className="block">Hearing minutes and attendance<textarea name="minutes" required minLength={10} maxLength={8000} rows={4} className={field}/></label>
 <label className="block">Outcome<select name="outcome" className={field}><option value="upheld">Upheld</option><option value="amended">Amended</option><option value="reversed">Reversed</option><option value="referred_back">Referred back</option></select></label>
 <label className="block">Reasons and amended terms<textarea name="reasons" required minLength={10} maxLength={4000} rows={4} className={field}/></label>
 <button className="rounded bg-forest-950 px-4 py-2 text-white">Record adjudication</button></form>:null}</>:null}
 </section>})}
 </div></main>;
}
