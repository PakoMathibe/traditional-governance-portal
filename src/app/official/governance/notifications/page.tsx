import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { saveGovernanceNotificationRule } from "./actions";
const events=[
 {type:"invited",name:"Meeting invitations",description:"Notify a person when they receive a meeting invitation."},
 {type:"status_changed",name:"Meeting status changes",description:"Notify invitees when the meeting status changes."},
 {type:"cancelled",name:"Meeting cancellations",description:"Notify invitees when a scheduled meeting is cancelled."},
 {type:"rescheduled",name:"Meeting time or venue changes",description:"Notify invitees when the scheduled time or venue changes."},
 {type:"assigned",name:"Resolution action assignments",description:"Notify a named active governance body member when an action is assigned."},
 {type:"progress_updated",name:"Resolution action progress",description:"Notify the assigned member when action status or progress changes."},
 {type:"rsvp_response",name:"Meeting RSVP responses",description:"Notify the meeting organiser when an invited person accepts, declines or responds tentatively."},
 {type:"rsvp_reminder",name:"Outstanding RSVP reminders",description:"Remind invitees who have not responded within 72 hours of a configured meeting deadline."},
 {type:"pack_published",name:"Meeting pack published",description:"Notify verified recipients of the affected edition."},
 {type:"pack_superseded",name:"Meeting pack superseded",description:"Notify verified recipients of the affected edition."},
 {type:"pack_corrected",name:"Meeting pack correction notes",description:"Notify verified recipients of the affected edition."},
 {type:"pack_withdrawn",name:"Meeting pack withdrawn",description:"Notify verified recipients of the affected edition."},
 {type:"pack_reminder",name:"Meeting pack reminders",description:"Remind verified recipients with outstanding acknowledgements."}
];
type Rule={event_type:string;is_enabled:boolean};
export default async function GovernanceNotificationSettings({searchParams}:{searchParams:Promise<{status?:string}>}){
 const access=await verifyOfficialAccess();
 if(access.status==="unauthenticated")redirect("/official-access");
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official?error=unauthorised");
 const db=await createClient();
 const {data,error}=await db.schema("makgotla").from("governance_workflow_notification_rules").select("event_type,is_enabled").eq("authority_id",access.membership.authority_id);
 const rules=(data??[]) as Rule[],params=await searchParams;
 const status=params.status==="saved"?"Governance notification settings saved.":params.status==="invalid"?"Select a valid event and try again.":params.status==="unavailable"?"Settings could not be saved. Refresh and try again.":null;
 return <main className="min-h-screen bg-[#f7f6f1] text-stone-800">
  <header className="border-b border-stone-200 bg-white"><div className="mx-auto max-w-4xl px-5 py-5 sm:px-8"><Link href="/official/meetings" className="text-sm font-semibold text-forest-800">← Meetings register</Link><p className="mt-3 text-xs font-semibold uppercase tracking-[0.16em] text-gold-700">Authority configuration</p><h1 className="mt-1 text-2xl font-semibold text-forest-950">Governance notification rules</h1><p className="mt-1 text-sm text-stone-500">Control which meeting and resolution workflow events create in-app notifications for this authority.</p></div></header>
  <div className="mx-auto max-w-4xl space-y-4 px-5 py-7 sm:px-8">
   {status?<p role={params.status==="invalid"||params.status==="unavailable"?"alert":"status"} className="rounded-xl border bg-white p-4 text-sm">{status}</p>:null}
   {error?<p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">Saved settings could not be loaded. Default notification behaviour remains active.</p>:null}
   <section className="rounded-xl border border-stone-200 bg-white p-5"><h2 className="font-semibold text-forest-950">How these controls work</h2><p className="mt-1 text-sm leading-6 text-stone-600">A disabled authority event suppresses future notifications for everyone in this authority. Community members can also turn off individual event types in their own notification preferences. Existing notifications are retained.</p><p className="mt-2 text-xs text-stone-500">Delivery is in-app only. Email, SMS, quiet hours and digests are not configured.</p></section>
   {events.map(event=>{const saved=rules.find(rule=>rule.event_type===event.type);return <article key={event.type} className="rounded-2xl border border-stone-200 bg-white p-5"><form action={saveGovernanceNotificationRule} className="flex flex-wrap items-center justify-between gap-4"><input type="hidden" name="eventType" value={event.type}/><div className="min-w-0 flex-1"><h2 className="font-semibold text-forest-950">{event.name}</h2><p className="mt-1 text-sm text-stone-500">{event.description}</p></div><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="enabled" defaultChecked={saved?.is_enabled??true} className="h-4 w-4 accent-emerald-800"/> Enabled</label><button className="rounded-lg bg-forest-950 px-4 py-2.5 text-sm font-semibold text-white">Save rule</button></form></article>})}
  </div>
 </main>;
}
