import Link from "next/link";
import { redirect } from "next/navigation";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { createClient } from "@/lib/supabase/server";
import { recordAttendance } from "./actions";

export default async function Attendance({searchParams}:{searchParams:Promise<{meeting?:string;status?:string}>}) {
 const a=await verifyOfficialAccess();
 if(a.status==="unauthenticated") redirect("/official-access");
 if(a.status!=="authorised"||a.membership.role_code!=="authority_admin") redirect("/official");
 const q=await searchParams, authority=a.membership.authority_id, db=await createClient();
 const meetings=await db.schema("makgotla").from("governance_meetings").select("id,body_id,title,starts_at,meeting_status,quorum_required").eq("authority_id",authority).order("starts_at",{ascending:false}).limit(200);
 const m=meetings.data?.find(x=>x.id===q.meeting);
 const field="w-full rounded-lg border bg-white px-3 py-2 text-sm";
 const day=m?new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Johannesburg",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(m.starts_at)):null;
 const members=m?await db.schema("makgotla").from("governance_body_memberships").select("id,person_id,body_role,starts_at,ends_at,membership_status").eq("authority_id",authority).eq("body_id",m.body_id).eq("membership_status","active"):null;
 const records=m?await db.schema("makgotla").from("governance_meeting_attendance").select("id,body_membership_id,person_id,attendance_status,notes").eq("authority_id",authority).eq("meeting_id",m.id):null;
 const people=m?await db.schema("makgotla").from("people").select("id,legal_first_name,legal_surname,person_number").eq("authority_id",authority).limit(2000):null;
 const eligible=members?.data?.filter(x=>day&&x.starts_at<=day&&(!x.ends_at||x.ends_at>=day))??[];
 const present=new Set((records?.data??[]).filter(r=>r.attendance_status==="present"&&eligible.some(x=>x.id===r.body_membership_id&&x.person_id===r.person_id)).map(r=>r.person_id)).size;
 const required=m?.quorum_required??0;
 const failed=meetings.error||members?.error||records?.error||people?.error;
 return <main className="min-h-screen bg-[#f7f6f1] text-stone-800"><header className="border-b bg-white"><div className="mx-auto max-w-4xl px-5 py-5"><Link href="/official/meetings" className="text-sm font-semibold">← Meetings register</Link><h1 className="mt-3 text-2xl font-bold">Attendance and quorum</h1><p className="text-sm">Record body-member attendance separately from invitations and RSVPs.</p></div></header>
 <div className="mx-auto max-w-4xl space-y-4 px-5 py-6">
 {q.status&&<p role="status" className="rounded-lg bg-white p-3">{q.status==="saved"?"Attendance saved.":"Attendance could not be saved. Check the meeting and membership."}</p>}
 {failed&&<p role="alert">Some data could not be loaded.</p>}
 <form method="get" className="space-y-2 rounded-xl border bg-white p-4"><label className="block">Meeting<select name="meeting" defaultValue={m?.id??""} required className={field}><option value="">Select meeting</option>{meetings.data?.map(x=><option key={x.id} value={x.id}>{x.title} · {new Date(x.starts_at).toLocaleDateString("en-ZA",{timeZone:"Africa/Johannesburg"})}</option>)}</select></label><button className="rounded-lg bg-forest-950 px-4 py-2 text-white">View register</button></form>
 {m&&<><section className="rounded-xl border bg-white p-5"><h2 className="text-lg font-semibold">{m.title}</h2><p>Present voting-body members: {present}</p><p>Required: {required}</p><p className="font-semibold">{required===0?"Quorum not configured":present>=required?"Quorum threshold met":"Quorum threshold not met"}</p><p className="text-sm text-stone-600">Indicative count of distinct active body members present on the meeting date; no separate voting eligibility or recusals applied.</p></section>
 <section className="space-y-3"><h2 className="text-lg font-semibold">Member register</h2>{!eligible.length&&<p>No active body memberships for this meeting date.</p>}
 {eligible.map(x=>{const person=people?.data?.find(p=>p.id===x.person_id);const record=records?.data?.find(r=>r.body_membership_id===x.id);return <form key={x.id} action={recordAttendance} className="space-y-2 rounded-xl border bg-white p-4"><input type="hidden" name="meeting" value={m.id}/><input type="hidden" name="membership" value={x.id}/><h3 className="font-semibold">{person?`${person.legal_first_name} ${person.legal_surname}`:"Member"} · {x.body_role}</h3><label className="block">Attendance<select name="attendance" required defaultValue={record?.attendance_status??""} className={field}><option value="" disabled>Not recorded</option>{["present","apology","absent","excused"].map(s=><option key={s} value={s}>{s}</option>)}</select></label><label className="block">Notes<input name="notes" maxLength={2000} defaultValue={record?.notes??""} className={field}/></label><button className="rounded-lg bg-forest-950 px-4 py-2 text-white">Save attendance</button></form>})}</section></>}
 </div></main>;
}
