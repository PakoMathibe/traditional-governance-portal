import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { saveWorkforceNotificationPreference, saveGovernanceNotificationPreference } from "./actions";
const governanceEvents=[
 {type:"invited",name:"Meeting invitations"},
 {type:"status_changed",name:"Meeting status changes"},
 {type:"cancelled",name:"Meeting cancellations"},
 {type:"rescheduled",name:"Meeting time or venue changes"},
 {type:"assigned",name:"Resolution action assignments"},
 {type:"progress_updated",name:"Resolution action progress updates"},
 {type:"rsvp_response",name:"Meeting RSVP responses"},
 {type:"rsvp_reminder",name:"Outstanding meeting RSVP reminders"},
 {type:"pack_published",name:"Meeting pack published"},
 {type:"pack_superseded",name:"Meeting pack superseded"},
 {type:"pack_corrected",name:"Meeting pack correction notes"},
 {type:"pack_withdrawn",name:"Meeting pack withdrawn"},
 {type:"pack_reminder",name:"Meeting pack acknowledgement reminders"}
];
const events=[
 {type:"request_submitted",name:"Leave request submitted"},
 {type:"supervisor_action_required",name:"Team request needs review"},
 {type:"request_approved",name:"Leave request approved"},
 {type:"request_rejected",name:"Leave request not approved"},
 {type:"request_cancelled",name:"Leave request cancelled"},
 {type:"supervisor_reminder",name:"Pending-request reminder"}
];
type LinkRow={authority_id:string;person_id:string};
type Employee={authority_id:string;person_id:string;employment_status:string};
type Preference={authority_id:string;person_id:string;event_type:string;enabled:boolean};
type Authority={id:string;name:string};
export default async function NotificationPreferencesPage({searchParams}:{searchParams:Promise<{status?:string}>}){
 const supabase=await createClient(),{data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user)redirect("/login");
 const {data:linkData,error:linkError}=await supabase.schema("makgotla").from("person_account_links")
  .select("authority_id,person_id").eq("user_id",user.id).eq("link_type","self").eq("verification_status","verified").limit(100);
 const links=(linkData??[]) as LinkRow[],personIds=[...new Set(links.map(x=>x.person_id))],authorityIds=[...new Set(links.map(x=>x.authority_id))];
 const [employeeResult,preferenceResult,authorityResult,governancePreferenceResult]=personIds.length?await Promise.all([
  supabase.schema("makgotla").from("workforce_employment_records").select("authority_id,person_id,employment_status").in("person_id",personIds).in("authority_id",authorityIds).in("employment_status",["active","on_leave"]).limit(100),
  supabase.schema("makgotla").from("workforce_leave_notification_preferences").select("authority_id,person_id,event_type,enabled").in("person_id",personIds).in("authority_id",authorityIds),
  supabase.schema("makgotla").from("traditional_authorities").select("id,name").in("id",authorityIds),
  supabase.schema("makgotla").from("governance_workflow_notification_preferences").select("authority_id,person_id,event_type,enabled").in("person_id",personIds).in("authority_id",authorityIds)
 ]):[{data:[],error:null},{data:[],error:null},{data:[],error:null},{data:[],error:null}];
 const employees=(employeeResult.data??[]) as Employee[],preferences=(preferenceResult.data??[]) as Preference[],authorities=(authorityResult.data??[]) as Authority[],governancePreferences=(governancePreferenceResult.data??[]) as Preference[];
 const valid=new Set(links.map(x=>x.authority_id+":"+x.person_id));
 const uniqueEmployees=employees.filter(e=>valid.has(e.authority_id+":"+e.person_id));
 const uniqueLinks=links.filter((link,index)=>links.findIndex(x=>x.authority_id===link.authority_id&&x.person_id===link.person_id)===index);
 const params=await searchParams,status=params.status==="saved"?"Notification preferences saved.":params.status==="invalid"?"Your verified identity could not be confirmed for that preference.":params.status==="unavailable"?"Preferences could not be saved. Refresh and try again.":null;
 const failed=Boolean(linkError||employeeResult.error||preferenceResult.error||authorityResult.error||governancePreferenceResult.error);
 return <main className="min-h-screen bg-[#f7f6f1] text-stone-800">
  <header className="border-b border-stone-200 bg-white"><div className="mx-auto max-w-4xl px-5 py-5 sm:px-8"><Link href="/community/notifications" className="text-sm font-semibold text-forest-800">← Notifications</Link><p className="mt-3 text-xs font-semibold uppercase tracking-[0.16em] text-gold-700">Your account</p><h1 className="mt-1 text-2xl font-semibold text-forest-950">Notification preferences</h1><p className="mt-1 text-sm text-stone-500">Choose which in-app governance and workforce updates you receive in Makgotla.</p></div></header>
  <div className="mx-auto max-w-4xl space-y-5 px-5 py-7 sm:px-8">
   {status?<p role={params.status==="unavailable"||params.status==="invalid"?"alert":"status"} className="rounded-xl border bg-white p-4 text-sm">{status}</p>:null}
   {failed?<p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Some preference information could not be loaded. Refresh the page and try again.</p>:null}
   {uniqueEmployees.length===0?<section className="rounded-2xl border border-stone-200 bg-white p-6"><h2 className="font-semibold text-forest-950">No active employee profile linked</h2><p className="mt-2 text-sm leading-6 text-stone-600">Workforce notification preferences become available when your verified community identity is linked to an active employee record. This does not affect other community notifications.</p></section>:uniqueEmployees.map(employee=><section key={employee.authority_id+employee.person_id} className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6"><p className="text-xs font-semibold uppercase tracking-wide text-gold-700">{authorities.find(a=>a.id===employee.authority_id)?.name??"Traditional authority"}</p><h2 className="mt-1 text-lg font-semibold text-forest-950">Workforce leave updates</h2><p className="mt-1 text-sm text-stone-500">Preferences for your verified employee identity.</p><div className="mt-4 divide-y divide-stone-100">{events.map(event=>{const preference=preferences.find(p=>p.authority_id===employee.authority_id&&p.person_id===employee.person_id&&p.event_type===event.type);return <form key={event.type} action={saveWorkforceNotificationPreference} className="flex flex-wrap items-center justify-between gap-3 py-3"><input type="hidden" name="authorityId" value={employee.authority_id}/><input type="hidden" name="personId" value={employee.person_id}/><input type="hidden" name="eventType" value={event.type}/><label className="flex-1 text-sm font-medium text-stone-700">{event.name}<span className="mt-0.5 block text-xs font-normal text-stone-500">In-app notification</span></label><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="enabled" defaultChecked={preference?.enabled??true} className="h-4 w-4 accent-emerald-800"/> Enabled</label><button className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-forest-900 hover:bg-stone-50">Save</button></form>})}</div></section>)}
   {uniqueLinks.map(link=><section key={"governance-"+link.authority_id+link.person_id} className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6"><p className="text-xs font-semibold uppercase tracking-wide text-gold-700">{authorities.find(a=>a.id===link.authority_id)?.name??"Traditional authority"}</p><h2 className="mt-1 text-lg font-semibold text-forest-950">Governance updates</h2><p className="mt-1 text-sm text-stone-500">Choose which meeting and resolution events appear in your inbox.</p><div className="mt-4 divide-y divide-stone-100">{governanceEvents.map(event=>{const preference=governancePreferences.find(p=>p.authority_id===link.authority_id&&p.person_id===link.person_id&&p.event_type===event.type);return <form key={event.type} action={saveGovernanceNotificationPreference} className="flex flex-wrap items-center justify-between gap-3 py-3"><input type="hidden" name="authorityId" value={link.authority_id}/><input type="hidden" name="personId" value={link.person_id}/><input type="hidden" name="eventType" value={event.type}/><label className="flex-1 text-sm font-medium text-stone-700">{event.name}<span className="mt-0.5 block text-xs font-normal text-stone-500">In-app notification</span></label><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="enabled" defaultChecked={preference?.enabled??true} className="h-4 w-4 accent-emerald-800"/> Enabled</label><button className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-forest-900 hover:bg-stone-50">Save</button></form>})}</div></section>)}
   <p className="text-xs leading-5 text-stone-500">Your authority may disable an event for everyone. These personal settings apply to governance workflow and workforce leave notifications. They do not change official leave decisions or control email/SMS delivery.</p>
  </div>
 </main>;
}
