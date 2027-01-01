import Link from "next/link";
import { redirect } from "next/navigation";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { createClient } from "@/lib/supabase/server";
import { invite, configureMeetingRsvp, addMeetingRsvpOrganiser, removeMeetingRsvpOrganiser, recordMeetingRsvpFollowUp } from "./actions";

function formatDate(value:string) {
 return new Date(value).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg",dateStyle:"medium",timeStyle:"short"});
}
function localInput(value:string|null) {
 if(!value) return "";
 return new Date(new Date(value).getTime()+2*60*60*1000).toISOString().slice(0,16);
}
export default async function Invitations({searchParams}:{searchParams:Promise<{status?:string}>}) {
 const a=await verifyOfficialAccess();
 if(a.status==="unauthenticated") redirect("/official-access");
 if(a.status!=="authorised"||a.membership.role_code!=="authority_admin") redirect("/official");
 const db=await createClient(),authority=a.membership.authority_id;
 const [m,p,i,o,f,l]=await Promise.all([
  db.schema("makgotla").from("governance_meetings").select("id,title,starts_at,meeting_status,rsvp_deadline_at,rsvp_reminders_enabled").eq("authority_id",authority).order("starts_at",{ascending:false}).limit(200),
  db.schema("makgotla").from("people").select("id,legal_first_name,legal_surname,person_number,person_status").eq("authority_id",authority).eq("person_status","active").order("legal_surname").limit(500),
  db.schema("makgotla").from("meeting_invitations").select("id,meeting_id,person_id,response,responded_at,created_at").eq("authority_id",authority).order("created_at",{ascending:false}).limit(1000),
  db.schema("makgotla").from("governance_meeting_rsvp_organisers").select("id,meeting_id,person_id").eq("authority_id",authority).order("created_at"),
  db.schema("makgotla").from("meeting_rsvp_followups").select("id,meeting_id,invitation_id,follow_up_type,note,created_at").eq("authority_id",authority).order("created_at",{ascending:false}).limit(1000),
  db.schema("makgotla").from("person_account_links").select("person_id").eq("authority_id",authority).eq("link_type","self").eq("verification_status","verified")
 ]);
 const params=await searchParams;
 const messages:Record<string,string>={saved:"Invitation recorded.",rsvp_saved:"RSVP deadline and reminder settings saved.",organiser_saved:"Delegated RSVP organiser added.",organiser_removed:"Delegated RSVP organiser removed.",followup_saved:"Follow-up record saved.",invalid:"Check the information entered and try again.",error:"The requested action could not be completed. Refresh and try again."};
 const field="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm";
 const meetings=m.data??[],invitations=i.data??[],people=p.data??[],organisers=o.data??[],followups=f.data??[],verifiedPersonIds=new Set((l.data??[]).map(x=>x.person_id)),verifiedPeople=people.filter(x=>verifiedPersonIds.has(x.id));
 return <main className="min-h-screen bg-[#f7f6f1] text-stone-800">
  <header className="border-b border-stone-200 bg-white"><div className="mx-auto max-w-5xl px-5 py-5 sm:px-8">
   <Link href="/official/meetings" className="text-sm font-semibold text-forest-800">← Meetings register</Link>
   <p className="mt-3 text-xs font-semibold uppercase tracking-[0.16em] text-gold-700">Governance administration</p>
   <h1 className="mt-1 text-2xl font-bold text-forest-950">Meeting invitations and RSVPs</h1>
   <p className="mt-1 text-sm text-stone-600">Manage invitations, response deadlines and reminders. All times are South African time.</p>
  </div></header>
  <div className="mx-auto max-w-5xl space-y-5 px-5 py-7 sm:px-8">
   {params.status&&messages[params.status]?<p role="status" className="rounded-xl border border-stone-200 bg-white p-4 text-sm">{messages[params.status]}</p>:null}
   {(m.error||p.error||i.error||o.error||f.error||l.error)?<p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Some meeting or invitation data could not be loaded. The information shown may be incomplete.</p>:null}
   <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
    <h2 className="text-lg font-semibold text-forest-950">Send an invitation</h2>
    <p className="mt-1 text-sm text-stone-500">Invite an existing person in this authority to a scheduled meeting.</p>
    <form action={invite} className="mt-4 grid gap-3 sm:grid-cols-2">
     <label className="block text-sm font-medium">Meeting<select name="meeting" required className={field+" mt-1"}><option value="">Select scheduled meeting</option>{meetings.filter(x=>x.meeting_status==="scheduled").map(x=><option key={x.id} value={x.id}>{x.title} · {formatDate(x.starts_at)}</option>)}</select></label>
     <label className="block text-sm font-medium">Person<select name="person" required className={field+" mt-1"}><option value="">Select person</option>{people.map(x=><option key={x.id} value={x.id}>{x.legal_first_name} {x.legal_surname} · {x.person_number}</option>)}</select></label>
     <div className="sm:col-span-2"><button className="rounded-lg bg-forest-950 px-4 py-2.5 text-sm font-semibold text-white">Send invitation</button></div>
    </form>
   </section>
   <section className="space-y-4">
    <div><h2 className="text-lg font-semibold text-forest-950">Meeting response overview</h2><p className="mt-1 text-sm text-stone-500">Response totals and deadline status are calculated from the existing invitation register.</p></div>
    {meetings.length===0?<div className="rounded-xl border bg-white p-5 text-sm text-stone-500">No meetings have been recorded.</div>:meetings.map(meeting=>{
     const rows=invitations.filter(x=>x.meeting_id===meeting.id);
     const accepted=rows.filter(x=>x.response==="accepted").length;
     const declined=rows.filter(x=>x.response==="declined").length;
     const tentative=rows.filter(x=>x.response==="tentative").length;
     const pending=rows.filter(x=>x.response==="pending").length;
     const responseCount=accepted+declined+tentative;
     return <article key={meeting.id} className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
      <div className="border-b border-stone-100 px-5 py-4 sm:px-6">
       <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-gold-700">{meeting.meeting_status.replaceAll("_"," ")}</p><h3 className="mt-1 font-semibold text-forest-950">{meeting.title}</h3><p className="mt-1 text-xs text-stone-500">{formatDate(meeting.starts_at)}</p></div>
        <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-600">{pending} awaiting response</span>
       </div>
       <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[["Invited",rows.length],["Accepted",accepted],["Declined",declined],["Tentative",tentative]].map(([label,value])=><div key={label} className="rounded-xl bg-stone-50 p-3"><p className="text-xs text-stone-500">{label}</p><p className="mt-1 text-xl font-semibold text-forest-950">{value}</p></div>)}
       </div>
       <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500"><span>{responseCount} of {rows.length} responses received</span><span>{meeting.rsvp_deadline_at?"Deadline: "+formatDate(meeting.rsvp_deadline_at):"No response deadline set"}</span></div>
      </div>
      {meeting.meeting_status==="scheduled"?<div className="border-b border-stone-100 bg-stone-50/70 px-5 py-4 sm:px-6">
       <h4 className="text-sm font-semibold text-forest-950">Response deadline and reminders</h4>
       <p className="mt-1 text-xs leading-5 text-stone-500">Enable reminders to notify verified invitees who have not responded. Reminders start within 72 hours of the deadline and repeat no more than once every 24 hours.</p>
       <form action={configureMeetingRsvp} className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
        <input type="hidden" name="meetingId" value={meeting.id}/>
        <label className="block text-sm font-medium">RSVP deadline (SAST)<input type="datetime-local" name="deadline" defaultValue={localInput(meeting.rsvp_deadline_at)} className={field+" mt-1"}/></label>
        <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" name="remindersEnabled" defaultChecked={meeting.rsvp_reminders_enabled} className="h-4 w-4 accent-emerald-800"/> Enable reminders</label>
        <button className="rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-forest-900 hover:bg-stone-100">Save settings</button>
       </form>
      </div>:null}
      <section className="border-b border-stone-100 bg-white px-5 py-4 sm:px-6">
       <h4 className="text-sm font-semibold text-forest-950">Delegated RSVP organisers</h4>
       <p className="mt-1 text-xs leading-5 text-stone-500">Add verified people with Makgotla accounts in this authority. They will receive RSVP response notifications alongside the meeting creator.</p>
       <form action={addMeetingRsvpOrganiser} className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input type="hidden" name="meetingId" value={meeting.id}/>
        <select name="personId" required className={field+" min-w-0 flex-1"} defaultValue=""><option value="">Select verified person</option>{verifiedPeople.filter(person=>!organisers.some(x=>x.meeting_id===meeting.id&&x.person_id===person.id)).map(person=><option key={person.id} value={person.id}>{person.legal_first_name} {person.legal_surname} · {person.person_number}</option>)}</select>
        <button className="rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-forest-900 hover:bg-stone-100">Add organiser</button>
       </form>
       {organisers.filter(x=>x.meeting_id===meeting.id).length===0?<p className="mt-3 text-xs text-stone-500">No additional RSVP organisers assigned.</p>:<div className="mt-3 flex flex-wrap gap-2">{organisers.filter(x=>x.meeting_id===meeting.id).map(person=>{const detail=people.find(x=>x.id===person.person_id);return <div key={person.id} className="flex items-center gap-2 rounded-lg bg-stone-50 px-3 py-2 text-xs"><span className="font-medium">{detail?detail.legal_first_name+" "+detail.legal_surname:"Verified person"}</span><form action={removeMeetingRsvpOrganiser}><input type="hidden" name="organiserId" value={person.id}/><button className="font-semibold text-rose-700">Remove</button></form></div>;})}</div>}
      </section>
      <section className="border-b border-stone-100 bg-stone-50/60 px-5 py-4 sm:px-6">
       <h4 className="text-sm font-semibold text-forest-950">Unanswered invitation follow-up</h4>
       <p className="mt-1 text-xs leading-5 text-stone-500">Record a call, email, in-person follow-up or manual reminder. This is an administrative record; it does not send an email or SMS.</p>
       {rows.filter(row=>row.response==="pending").length===0?<p className="mt-3 text-sm text-stone-500">There are no unanswered invitations for this meeting.</p>:<div className="mt-3 space-y-3">{rows.filter(row=>row.response==="pending").map(row=>{const person=people.find(x=>x.id===row.person_id);const history=followups.filter(x=>x.invitation_id===row.id);return <div key={row.id} className="rounded-xl border border-stone-200 bg-white p-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-medium">{person?person.legal_first_name+" "+person.legal_surname:"Invited person"}</p><span className="text-xs text-stone-500">{history.length} follow-up record(s)</span></div>
        <form action={recordMeetingRsvpFollowUp} className="mt-3 grid gap-2 sm:grid-cols-[150px_1fr_auto]">
         <input type="hidden" name="meetingId" value={meeting.id}/><input type="hidden" name="invitationId" value={row.id}/>
         <select name="followUpType" className={field} defaultValue="manual_reminder"><option value="manual_reminder">Manual reminder</option><option value="phone_call">Phone call</option><option value="email">Email sent</option><option value="in_person">In person</option><option value="other">Other</option></select>
         <input name="note" required minLength={3} maxLength={2000} placeholder="Record the outcome or next step" className={field}/>
         <button className="rounded-lg bg-forest-950 px-3 py-2 text-xs font-semibold text-white">Record</button>
        </form>
        {history.length>0?<div className="mt-3 space-y-2 border-t border-stone-100 pt-3">{history.map(item=><div key={item.id} className="text-xs"><p className="font-semibold text-stone-700">{item.follow_up_type.replaceAll("_"," ")} · {formatDate(item.created_at)}</p><p className="mt-0.5 whitespace-pre-wrap text-stone-600">{item.note}</p></div>)}</div>:null}
       </div>;})}</div>}
      </section>
      <div className="divide-y divide-stone-100 px-5 sm:px-6">
       <details className="py-3"><summary className="cursor-pointer text-sm font-semibold text-forest-800">View invitee responses ({rows.length})</summary>
        {rows.length===0?<p className="pt-3 text-sm text-stone-500">No invitations recorded for this meeting.</p>:<div className="mt-2 divide-y divide-stone-100">{rows.map(row=><div key={row.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"><div><p className="font-medium text-stone-800">{people.find(person=>person.id===row.person_id)?.legal_first_name} {people.find(person=>person.id===row.person_id)?.legal_surname} <span className="text-xs text-stone-500">· {people.find(person=>person.id===row.person_id)?.person_number}</span></p><p className="mt-0.5 text-xs text-stone-500">{row.responded_at?"Responded "+formatDate(row.responded_at):"Invited "+formatDate(row.created_at)}</p></div><span className={"rounded-full px-2.5 py-1 text-xs font-semibold "+(row.response==="accepted"?"bg-emerald-50 text-emerald-800":row.response==="declined"?"bg-rose-50 text-rose-800":row.response==="tentative"?"bg-amber-50 text-amber-800":"bg-stone-100 text-stone-700")}>{row.response}</span></div>)}</div>}
       </details>
      </div>
     </article>;
    })}
   </section>
  </div>
 </main>;
}
