import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
import {inviteWitness,reviewWitnessStatement,recordAttendance} from "./actions";
type Hearing={id:string;scheduled_at:string;venue:string;status:string;reviewer_id:string};
type Witness={id:string;hearing_id:string;person_id:string;reason:string;response:string|null};
async function HearingWitnesses({h}:{h:Hearing}){
 const db=await createClient();
 const [o,r]=await Promise.all([db.schema("makgotla").rpc("appeal_witness_options",{v:h.id}),db.schema("makgotla").rpc("appeal_witness_register")]);
 const sr=await db.schema("makgotla").rpc("appeal_witness_statement_register");
 const statements=(sr.data??[]) as {id:string;invitation_id:string;hearing_id:string;statement:string;has_conflict:boolean;conflict_declaration:string;review_status:string|null;review_notes:string|null}[];
 const ar=await db.schema("makgotla").rpc("appeal_witness_attendance_register");
 const attendance=(ar.data??[]) as {invitation_id:string;attendance:string;notes:string;conflict_resolution:string;resolution_notes:string|null}[];
 const options=(o.data??[]) as {person_id:string}[], rows=(r.data??[]) as Witness[];
 return <section className="space-y-3 rounded-xl bg-white p-5"><h2 className="font-semibold">Hearing {h.id}</h2><p>{new Date(h.scheduled_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})} · {h.venue}</p>
 {o.error||r.error?<p role="alert">Witness records could not be loaded.</p>:null}
 {sr.error?<p role="alert">Statements could not be loaded.</p>:null}
 {statements.filter(s=>s.hearing_id===h.id).map(s=><div key={s.id} className="space-y-2 rounded border p-3"><h3 className="font-semibold">Witness statement</h3><p>{s.statement}</p><p>Conflict declared: {s.has_conflict?"Yes":"No"}</p><p>{s.conflict_declaration}</p><p>Review: {s.review_status??"Pending"} · {s.review_notes}</p>
 {!s.review_status?<form action={reviewWitnessStatement} className="space-y-2"><input type="hidden" name="id" value={s.id}/><select name="result" className="block w-full rounded border p-2"><option value="verified">Verified</option><option value="inconclusive">Inconclusive</option><option value="not_verified">Not verified</option></select><label className="block">Review notes<textarea name="notes" required minLength={10} maxLength={4000} className="block w-full rounded border p-2"/></label><button className="rounded bg-forest-950 px-3 py-2 text-white">Save review</button></form>:null}</div>)}
 {ar.error?<p role="alert">Attendance could not be loaded.</p>:null}
 {rows.filter(w=>w.hearing_id===h.id).map(w=>{const a=attendance.find(x=>x.invitation_id===w.id);return <div key={w.id} className="space-y-2 rounded border p-3"><p>Person {w.person_id} · {w.response??"Pending"} · {w.reason}</p>
 {a?<p>Attendance: {a.attendance} · Conflict: {a.conflict_resolution} · {a.notes} · {a.resolution_notes}</p>:w.response==="accepted"&&!ar.error?<form action={recordAttendance} className="space-y-2"><input type="hidden" name="id" value={w.id}/><label className="block">Attendance<select name="attendance" className="block w-full rounded border p-2"><option value="present">Present</option><option value="absent">Absent</option><option value="excused">Excused</option></select></label><label className="block">Conflict status<select name="conflict" className="block w-full rounded border p-2"><option value="pending">Pending</option><option value="none">None</option><option value="resolved">Resolved</option></select></label><label className="block">Attendance notes<textarea name="notes" required minLength={10} maxLength={2000} className="block w-full rounded border p-2"/></label><label className="block">Resolution notes (required if resolved)<textarea name="resolution" maxLength={2000} className="block w-full rounded border p-2"/></label><button className="rounded bg-forest-950 px-3 py-2 text-white">Record attendance</button></form>:null}</div>})}
 {options.length?<form action={inviteWitness} className="space-y-2"><input type="hidden" name="hearing" value={h.id}/><label className="block">Verified person<select name="person" required className="block w-full rounded border p-2"><option value="">Select person ID</option>{options.map(p=><option key={p.person_id} value={p.person_id}>{p.person_id}</option>)}</select></label><label className="block">Reason for invitation<textarea name="reason" required minLength={10} maxLength={2000} className="block w-full rounded border p-2"/></label><button className="rounded bg-forest-950 px-3 py-2 text-white">Invite witness</button></form>:<p>No additional verified people available.</p>}</section>;
}
export default async function Page({searchParams}:{searchParams:Promise<{status?:string}>}){
 const access=await verifyOfficialAccess();if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official-access");
 const db=await createClient();const {data,error}=await db.schema("makgotla").from("succession_appeal_hearings").select("id,scheduled_at,venue,status,reviewer_id").eq("authority_id",access.membership.authority_id).eq("reviewer_id",access.user.id).eq("status","scheduled");
 const status=(await searchParams).status;
 return <main className="min-h-screen bg-[#f7f6f1] p-5"><div className="mx-auto max-w-4xl space-y-4"><Link href="/official/land/appeal-hearings">← Appeal hearings</Link><h1 className="text-2xl font-semibold">Witness invitations</h1><p>Assigned reviewers may invite verified community members before the hearing.</p><Link className="underline" href="/official/land/appeal-conflicts">Manage conflict declarations and escalation</Link>{status?<p role="status">{status==="saved"?"Invitation saved.":"Invitation could not be saved."}</p>:null}{error?<p role="alert">Unable to load hearings.</p>:null}{(data??[]).map(h=><HearingWitnesses key={h.id} h={h as Hearing}/>)}</div></main>;
}
