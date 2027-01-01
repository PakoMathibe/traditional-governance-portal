import Link from "next/link";
import { redirect } from "next/navigation";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { createAdminClient } from "@/lib/supabase/admin";
import { updateNotificationWorkerControl } from "./actions";

export const dynamic = "force-dynamic";

type Run = { id:string; trigger_source:string; status:string; skip_reason:string|null; started_at:string; claimed:number; eligible:number; suppressed:number; deferred:number; error_code:string|null };
type Settings = { enabled?:boolean; paused?:boolean; batch_size?:number; min_interval_seconds?:number };
type Event = { action:string; actor_source:string; actor_user_id:string|null; changed_at:string; previous_settings:Settings; new_settings:Settings };
type Status = {
 control:{enabled:boolean;paused:boolean;batch_size:number;min_interval_seconds:number;last_started_at:string|null;active_run:boolean};
 last_24_hours:{runs:number;completed:number;failed:number;skipped:number;claimed:number;eligible:number;suppressed:number;deferred:number;messages_sent:number};
 recent_runs:Run[]; control_history:Event[];
};
const dateLabel=(value:string|null|undefined)=>value?new Date(value).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg",dateStyle:"medium",timeStyle:"short"})+" SAST":"—";
function ControlForm({action,label,tone="plain"}:{action:string;label:string;tone?:"primary"|"plain"|"danger"}) {
 const style=tone==="primary"?"bg-forest-950 text-white hover:bg-forest-800":tone==="danger"?"border border-red-200 bg-red-50 text-red-800 hover:bg-red-100":"border border-stone-300 bg-white text-stone-700 hover:bg-stone-50";
 return <form action={updateNotificationWorkerControl}><input type="hidden" name="action" value={action}/><button className={`rounded-lg px-4 py-2.5 text-sm font-semibold ${style}`}>{label}</button></form>;
}
function Metric({label,value}:{label:string;value:number}) {
 return <div className="rounded-xl border border-stone-200 bg-white p-4"><p className="text-xs font-medium uppercase tracking-wide text-stone-500">{label}</p><p className="mt-2 text-2xl font-semibold tabular-nums text-forest-950">{value.toLocaleString("en-ZA")}</p></div>;
}
export default async function NotificationWorkerOperationsPage({searchParams}:{searchParams:Promise<{status?:string}>}) {
 const access=await verifyOfficialAccess();
 if(access.status==="unauthenticated") redirect("/official-access");
 if(access.status==="verification_error") redirect("/official-access?error=verification");
 if(access.status!=="authorised_platform") redirect("/official?error=unauthorised");
 const [params,result]=await Promise.all([searchParams,createAdminClient().schema("makgotla").rpc("get_official_notification_worker_status")]);
 const status=result.error?null:result.data as Status;
 const control=status?.control,metrics=status?.last_24_hours;
 const ready=Boolean(control?.enabled&&!control?.paused);
 return <main className="min-h-screen bg-[#f7f6f1] px-5 py-8 text-stone-800 sm:px-8"><div className="mx-auto max-w-7xl space-y-6">
  <Link href="/official" className="text-sm font-semibold text-forest-800 hover:underline">← Platform workspace</Link>
  <header className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-700">Platform operations</p><div className="mt-2 flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-2xl font-semibold tracking-tight text-forest-950 sm:text-3xl">Notification worker</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-stone-600">Monitor scheduled notification processing and control the dry-run worker. These controls do not enable email or SMS delivery.</p></div><span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900">Dry-run only · 0 messages sent</span></div></header>
  {params.status==="updated"?<p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">Worker controls updated and recorded in the audit history.</p>:null}
  {params.status==="error"?<p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">The worker controls could not be updated. No change was confirmed.</p>:null}
  {!status||!control||!metrics?<section role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">Operational status is unavailable. Controls have been withheld; refresh to try again.</section>:<>
   <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
    <div className="rounded-xl border border-stone-200 bg-white p-5"><p className="text-xs uppercase tracking-wide text-stone-500">Worker state</p><p className="mt-2 text-lg font-semibold text-forest-950">{ready?"Enabled":"Not active"}</p><p className="mt-1 text-xs text-stone-500">{control.enabled?"Enabled":"Disabled"} · {control.paused?"Paused":"Not paused"}</p></div>
    <div className="rounded-xl border border-stone-200 bg-white p-5"><p className="text-xs uppercase tracking-wide text-stone-500">Execution</p><p className="mt-2 text-lg font-semibold text-forest-950">{control.active_run?"Run active":"No active run"}</p><p className="mt-1 text-xs text-stone-500">Last started: {dateLabel(control.last_started_at)}</p></div>
    <div className="rounded-xl border border-stone-200 bg-white p-5"><p className="text-xs uppercase tracking-wide text-stone-500">Batch limit</p><p className="mt-2 text-lg font-semibold text-forest-950">{control.batch_size} jobs</p><p className="mt-1 text-xs text-stone-500">Maximum allowed: 10</p></div>
    <div className="rounded-xl border border-stone-200 bg-white p-5"><p className="text-xs uppercase tracking-wide text-stone-500">Minimum interval</p><p className="mt-2 text-lg font-semibold text-forest-950">{Math.round(control.min_interval_seconds/60)} minutes</p><p className="mt-1 text-xs text-stone-500">Between worker runs</p></div>
   </section>
   <section className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-7"><div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="font-semibold text-forest-950">Operational controls</h2><p className="mt-1 max-w-2xl text-sm leading-6 text-stone-600">Enabling and resuming are separate actions. Both must be satisfied before a run can proceed.</p></div><span className={`rounded-full px-3 py-1 text-xs font-semibold ${ready?"bg-emerald-50 text-emerald-800":"bg-stone-100 text-stone-700"}`}>{ready?"Eligible to run":"Execution blocked"}</span></div>
    <div className="mt-5 flex flex-wrap gap-2">{control.enabled?<ControlForm action="disable" label="Disable worker" tone="danger"/>:<ControlForm action="enable" label="Enable worker" tone="primary"/>}{control.paused?<ControlForm action="resume" label="Resume worker" tone="primary"/>:<ControlForm action="pause" label="Pause worker"/>}</div>
    <form action={updateNotificationWorkerControl} className="mt-6 grid gap-4 border-t border-stone-100 pt-6 sm:grid-cols-[1fr_1fr_auto] sm:items-end"><input type="hidden" name="action" value="configure"/>
     <label className="block text-sm font-medium text-stone-700">Maximum batch size<select name="batch_size" defaultValue={String(control.batch_size)} className="mt-2 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm">{[1,5,10].map(v=><option key={v} value={v}>{v} jobs</option>)}</select></label>
     <label className="block text-sm font-medium text-stone-700">Minimum interval<select name="min_interval_seconds" defaultValue={String(control.min_interval_seconds)} className="mt-2 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm">{[900,1800,3600,14400,86400].map(v=><option key={v} value={v}>{v<3600?`${v/60} minutes`:v/3600===24?"24 hours":`${v/3600} hour(s)`}</option>)}</select></label>
     <button className="rounded-lg bg-forest-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest-800">Save limits</button>
    </form><p className="mt-4 text-xs leading-5 text-stone-500">These settings limit processing frequency and volume. They do not configure providers, consent or message content.</p>
   </section>
   <section><div className="mb-3 flex flex-wrap items-end justify-between gap-3"><div><h2 className="font-semibold text-forest-950">Last 24 hours</h2><p className="mt-1 text-xs text-stone-500">Aggregate worker execution metrics</p></div><span className="text-xs font-medium text-stone-500">Messages sent: {metrics.messages_sent} · Provider remains disabled</span></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{Object.entries({Runs:metrics.runs,Completed:metrics.completed,Failed:metrics.failed,Skipped:metrics.skipped,Claimed:metrics.claimed,Eligible:metrics.eligible,Suppressed:metrics.suppressed,Deferred:metrics.deferred}).map(([label,value])=><Metric key={label} label={label} value={value}/>)}</div></section>
   <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white"><div className="border-b border-stone-100 px-5 py-4 sm:px-6"><h2 className="font-semibold text-forest-950">Recent execution history</h2><p className="mt-1 text-xs text-stone-500">Latest 20 runs · South African time</p></div>{!status.recent_runs?.length?<p className="p-6 text-sm text-stone-500">No worker runs have been recorded.</p>:<div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-stone-50 text-xs uppercase tracking-wide text-stone-500"><tr>{["Started","Trigger","Status","Claimed","Eligible","Suppressed","Deferred","Reason / error"].map(h=><th key={h} className="px-4 py-3">{h}</th>)}</tr></thead><tbody className="divide-y divide-stone-100">{status.recent_runs.map(run=><tr key={run.id}><td className="whitespace-nowrap px-4 py-3 text-stone-600">{dateLabel(run.started_at)}</td><td className="px-4 py-3 capitalize">{run.trigger_source}</td><td className="px-4 py-3 capitalize">{run.status}</td><td className="px-4 py-3 tabular-nums">{run.claimed}</td><td className="px-4 py-3 tabular-nums">{run.eligible}</td><td className="px-4 py-3 tabular-nums">{run.suppressed}</td><td className="px-4 py-3 tabular-nums">{run.deferred}</td><td className="px-4 py-3 text-xs text-stone-500">{run.skip_reason??run.error_code??"—"}</td></tr>)}</tbody></table></div>}</section>
   <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white"><div className="border-b border-stone-100 px-5 py-4 sm:px-6"><h2 className="font-semibold text-forest-950">Operational control audit</h2><p className="mt-1 text-xs text-stone-500">Latest 20 changes and actor attribution</p></div>{!status.control_history?.length?<p className="p-6 text-sm text-stone-500">No control changes have been recorded.</p>:<div className="divide-y divide-stone-100">{status.control_history.map((event,i)=><article key={event.changed_at+event.action+i} className="flex flex-wrap items-start justify-between gap-3 p-4 sm:px-6"><div><p className="text-sm font-semibold capitalize text-forest-950">{event.action}</p><p className="mt-1 text-xs text-stone-500">{event.actor_source==="platform_admin"?"Platform administrator":"Protected worker control"}{event.actor_user_id?` · Account ${event.actor_user_id.slice(0,8)}…`:""}</p></div><div className="text-right"><p className="text-xs text-stone-600">{dateLabel(event.changed_at)}</p><p className="mt-1 text-[11px] text-stone-500">Batch {event.previous_settings.batch_size??"—"} → {event.new_settings.batch_size??"—"} · Interval {event.new_settings.min_interval_seconds??event.previous_settings.min_interval_seconds??"—"} sec</p></div></article>)}</div>}</section>
  </>}
  <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-5 text-xs text-stone-500"><span>Makgotla · Platform administration</span><span>Worker status is refreshed when this page is loaded.</span></footer>
 </div></main>;
}
