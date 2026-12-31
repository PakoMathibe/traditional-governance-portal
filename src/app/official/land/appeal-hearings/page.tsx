import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { manageAppealHearing, reviewHearingEvidence } from "./actions";
type Appeal={id:string;grounds:string;evidence_statement:string;status:string};
type Hearing={id:string;appeal_id:string;reviewer_id:string;scheduled_at:string;venue:string;status:string;minutes:string|null;recommendation:string|null;reasons:string|null};
type Reviewer={user_id:string;role_title:string};
export default async function AppealHearings({searchParams}:{searchParams:Promise<{status?:string}>}){
 const access=await verifyOfficialAccess();if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official-access");
 const db=await createClient(),a=access.membership.authority_id;
 const [ar,hr,rr]=await Promise.all([
 db.schema("makgotla").from("succession_decision_appeals").select("id,grounds,evidence_statement,status").eq("authority_id",a).order("submitted_at",{ascending:false}).limit(1000),
 db.schema("makgotla").from("succession_appeal_hearings").select("id,appeal_id,reviewer_id,scheduled_at,venue,status,minutes,recommendation,reasons").eq("authority_id",a).limit(1000),
 db.schema("makgotla").rpc("appeal_reviewer_options")]);
 const pr=await db.schema("makgotla").rpc("official_appeal_participation");
 const participation=(pr.data??[]) as {hearing_id:string;response:string|null;attendance:string|null}[];
 const evidenceResult=await db.schema("makgotla").rpc("appeal_evidence_register");
 const evidence=(evidenceResult.data??[]) as {id:string;hearing_id:string;statement:string;reference:string;review_status:string|null;review_notes:string|null}[];
 const readiness=await Promise.all(((hr.data??[]) as Hearing[]).map(async h=>{const r=await db.schema("makgotla").rpc("appeal_readiness",{v:h.id});return {id:h.id,checks:(r.data??[]) as {check_name:string;ready:boolean}[],error:!!r.error};}));
 const appeals=(ar.data??[]) as Appeal[], hearings=(hr.data??[]) as Hearing[], reviewers=(rr.data??[]) as Reviewer[],status=(await searchParams).status;
 const field="mt-1 w-full rounded border border-stone-300 p-2";
 return <main className="min-h-screen bg-[#f7f6f1] p-5"><div className="mx-auto max-w-4xl space-y-5">
 <Link href="/official/land/appeals" className="font-semibold text-forest-800">← Decision appeals</Link>
 <h1 className="text-2xl font-semibold text-forest-950">Appeal hearings</h1>
 <Link href="/official/land/appeal-witnesses" className="font-semibold text-forest-800">Manage witness invitations →</Link>
 <p className="text-sm text-stone-600">Assign an independent authority administrator and schedule a hearing. Times are South African time. The assigned reviewer records minutes and the final outcome after the scheduled time.</p>
 {status?<p role="status">{status==="saved"?"Hearing updated.":"Unable to save. Check the details, reviewer eligibility and hearing time."}</p>:null}
 {ar.error||hr.error||rr.error?<p role="alert">Some hearing data could not be loaded.</p>:null}
 {appeals.length===0?<p>No appeals available.</p>:appeals.map(a=>{const h=hearings.find(x=>x.appeal_id===a.id);return <section key={a.id} className="space-y-3 rounded-xl bg-white p-5">
 <h2 className="font-semibold">Appeal {a.id}</h2><p><b>Grounds:</b> {a.grounds}</p><p><b>Evidence statement:</b> {a.evidence_statement||"None"}</p>
 {!h&&a.status==="submitted"?<form action={manageAppealHearing} className="space-y-3">
 <input type="hidden" name="id" value={a.id}/><input type="hidden" name="mode" value="schedule"/>
 <label className="block">Independent reviewer<select name="reviewer" required className={field}><option value="">Select reviewer</option>{reviewers.map(r=><option key={r.user_id} value={r.user_id}>{r.role_title} · {r.user_id}</option>)}</select></label>
 <label className="block">Hearing date and time (SAST)<input type="datetime-local" name="time" required className={field}/></label>
 <label className="block">Venue or meeting location<input name="place" required minLength={2} maxLength={500} className={field}/></label>
 <button className="rounded bg-forest-950 px-4 py-2 text-white">Schedule hearing</button></form>:null}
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