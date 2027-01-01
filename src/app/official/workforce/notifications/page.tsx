import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { saveWorkforceNotificationRule } from "./actions";

const events = [
 { type:"request_submitted", name:"Request submitted", description:"Confirmation sent to an employee when they submit leave." , title:"Leave request submitted", message:"Your {leave_name} request for {start_date} to {end_date} has been submitted and is awaiting a decision." },
 { type:"supervisor_action_required", name:"Supervisor review", description:"A direct supervisor is asked to review a new leave request.", title:"Leave request needs your review", message:"{employee_name} has submitted a {leave_name} request for {start_date} to {end_date}. Please review it in Workforce approvals." },
 { type:"request_approved", name:"Request approved", description:"Decision notification sent to the employee.", title:"Leave request approved", message:"Your {leave_name} request for {start_date} to {end_date} has been approved." },
 { type:"request_rejected", name:"Request not approved", description:"Decision notification sent to the employee.", title:"Leave request not approved", message:"Your {leave_name} request for {start_date} to {end_date} was not approved. Please review the decision with your supervisor or authority." },
 { type:"request_cancelled", name:"Request cancelled", description:"Cancellation notice for the employee and, where applicable, their supervisor.", title:"Leave request cancelled", message:"Your {leave_name} request for {start_date} to {end_date} has been cancelled." },
 { type:"supervisor_reminder", name:"Pending-request reminder", description:"Daily reminder for a supervisor when a request has been pending for at least 48 hours.", title:"Leave request awaiting your decision", message:"{employee_name}'s {leave_name} request for {start_date} to {end_date} is still awaiting a decision. Please review it in Workforce approvals." }
];
type Rule = { event_type:string; is_enabled:boolean; title_template:string|null; message_template:string|null };
export default async function WorkforceNotificationSettings({searchParams}:{searchParams:Promise<{status?:string}>}) {
 const access=await verifyOfficialAccess();
 if(access.status==="unauthenticated") redirect("/official-access");
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin") redirect("/official?error=unauthorised");
 const supabase=await createClient();
 const {data,error}=await supabase.schema("makgotla").from("workforce_leave_notification_rules")
   .select("event_type,is_enabled,title_template,message_template")
   .eq("authority_id",access.membership.authority_id);
 const rules=(data??[]) as Rule[];
 const params=await searchParams;
 const status=params.status==="saved"?"Notification settings saved.":params.status==="invalid"?"Check the title and message lengths.":params.status==="unavailable"?"Settings could not be saved. Refresh and try again.":null;
 return <main className="min-h-screen bg-[#f7f6f1] text-stone-800">
  <header className="border-b border-stone-200 bg-white"><div className="mx-auto max-w-5xl px-5 py-5 sm:px-8">
   <Link href="/official/workforce/leave" className="text-sm font-semibold text-forest-800">← Leave management</Link>
   <p className="mt-3 text-xs font-semibold uppercase tracking-[0.16em] text-gold-700">Authority configuration</p>
   <h1 className="mt-1 text-2xl font-semibold text-forest-950">Leave notification rules</h1>
   <p className="mt-1 max-w-2xl text-sm leading-6 text-stone-500">Choose which leave events create in-app notifications and customise the wording used by your authority.</p>
  </div></header>
  <div className="mx-auto max-w-5xl space-y-5 px-5 py-7 sm:px-8">
   {status?<p role={params.status==="unavailable"||params.status==="invalid"?"alert":"status"} className="rounded-xl border border-stone-200 bg-white p-4 text-sm">{status}</p>:null}
   {error?<p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Saved rules could not be loaded. Default notification behaviour remains active.</p>:null}
   <section className="rounded-xl border border-stone-200 bg-white p-4 sm:p-5"><h2 className="font-semibold text-forest-950">Available template fields</h2><p className="mt-1 text-sm text-stone-600">Use these placeholders in your wording: <code>{"{employee_name}"}</code>, <code>{"{leave_name}"}</code>, <code>{"{start_date}"}</code> and <code>{"{end_date}"}</code>. Unknown placeholders are left as written.</p><p className="mt-2 text-xs text-stone-500">Changes affect new notifications only. Existing notifications are retained unchanged. Delivery remains in-app; email and SMS are not configured.</p></section>
   {events.map(event=>{const saved=rules.find(r=>r.event_type===event.type);return <article key={event.type} className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
    <form action={saveWorkforceNotificationRule} className="space-y-4">
     <input type="hidden" name="eventType" value={event.type}/>
     <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold text-forest-950">{event.name}</h2><p className="mt-1 text-sm text-stone-500">{event.description}</p></div>
      <label className="flex items-center gap-2 rounded-full bg-stone-50 px-3 py-2 text-sm font-medium"><input type="checkbox" name="enabled" defaultChecked={saved?.is_enabled??true} className="h-4 w-4 accent-emerald-800"/> Enabled</label>
     </div>
     <div><label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500">Notification title</label><input name="title" required minLength={2} maxLength={160} defaultValue={saved?.title_template??event.title} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm"/></div>
     <div><label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500">Message</label><textarea name="message" required minLength={2} maxLength={1200} rows={3} defaultValue={saved?.message_template??event.message} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm leading-6"/></div>
     <div className="flex justify-end"><button className="rounded-lg bg-forest-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest-800">Save rule</button></div>
    </form>
   </article>})}
   <p className="text-xs leading-5 text-stone-500">If an authority has not saved a rule for an event, Makgotla uses the standard default and keeps the event enabled. Disabling a rule stops future notifications of that event; it does not remove notification history.</p>
  </div>
 </main>;
}
