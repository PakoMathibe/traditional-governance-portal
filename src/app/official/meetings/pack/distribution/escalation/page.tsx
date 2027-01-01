import Link from "next/link";
import {redirect} from "next/navigation";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
import {createClient} from "@/lib/supabase/server";
import {distributionReport,reportDate} from "@/lib/meeting-pack-distribution-report";
import {escalationAction} from "./actions";
import {currentEpochMilliseconds} from "@/lib/server-clock";
export default async function Escalation({searchParams}:{searchParams:Promise<{edition?:string;status?:string}>}){
 const a=await verifyOfficialAccess();if(a.status==="unauthenticated")redirect("/official-access");
 if(a.status!=="authorised"||a.membership.role_code!=="authority_admin")redirect("/official?error=unauthorised");
 const q=await searchParams,back="/official/meetings/pack/distribution";
 if(!q.edition)return <main className="p-6"><Link href={back}>Select an edition in the distribution tracker</Link></main>;
 const id=q.edition, report=await distributionReport(a.membership.authority_id,id);
 if(!report)return <main className="p-6">Edition not found. <Link href={back}>Back</Link></main>;
 const db=(await createClient()).schema("makgotla");
 const [settings,history,events]=await Promise.all([
 db.from("pack_escalation_settings").select("*").eq("authority_id",a.membership.authority_id).eq("publication_id",id).maybeSingle(),
 db.from("pack_escalation_history").select("*").eq("authority_id",a.membership.authority_id).eq("publication_id",id).order("created_at",{ascending:false}).limit(100),
 db.from("governance_meeting_pack_publication_events").select("event_type").eq("authority_id",a.membership.authority_id).eq("publication_id",id).in("event_type",["withdrawn","superseded"])
 ]);
 const runs=await db.from("pack_escalation_runs").select("id,started_at,outcome,notifications_created").eq("authority_id",a.membership.authority_id).eq("publication_id",id).order("started_at",{ascending:false}).limit(50);
 const s=settings.data,active=!events.error&&!events.data?.length,overdue=!!s&&currentEpochMilliseconds()>=new Date(s.deadline).getTime(), outstanding=report.rows.filter(x=>!x.complete).length;
 const deadline=s?new Date(new Date(s.deadline).getTime()+7200000).toISOString().slice(0,16):"";
 return <main className="min-h-screen bg-stone-50 p-5 text-stone-800"><div className="mx-auto max-w-4xl space-y-5">
 <Link href={back+"?edition="+encodeURIComponent(id)}>← Distribution tracker</Link>
 <header className="rounded-xl border bg-white p-5"><p className="text-xs font-semibold uppercase">Governance administration · S78</p><h1 className="text-2xl font-semibold">Acknowledgement escalation</h1><p>{report.pub.meeting_title} · Edition {report.pub.publication_number}</p></header>
 {q.status&&<p role="status">{q.status==="ok"?"Operation completed.":"Operation failed; check settings and edition eligibility."}</p>}
 {(settings.error||history.error||events.error)&&<p role="alert">Some escalation data could not be loaded.</p>}
 <Link className="inline-block font-semibold underline" href={"/official/meetings/pack/distribution/escalation/report?edition="+encodeURIComponent(id)}>Escalation reports and history →</Link>
 <Link className="inline-block font-semibold underline" href="/official/meetings/pack/distribution/escalation/register">All escalation cases →</Link>
 <Link className="inline-block font-semibold underline" href={"/official/meetings/pack/distribution/escalation/case?edition="+encodeURIComponent(id)}>Manage escalation case →</Link>
 <section className="rounded-xl border bg-white p-5"><h2 className="text-lg font-semibold">Escalation status</h2><p>{outstanding} outstanding · {overdue?"Deadline passed":"Not overdue"} · {active?"Active edition":"Inactive edition"}</p><p>{s?"Deadline: "+reportDate(s.deadline)+" SAST":"No deadline configured"}</p></section>
 <section className="rounded-xl border bg-white p-5"><h2 className="text-lg font-semibold">Escalation rules</h2>
 <form action={escalationAction} className="mt-3 grid gap-3"><input type="hidden" name="edition" value={id}/><input type="hidden" name="operation" value="save"/>
 <label>Deadline (SAST)<input className="block rounded border p-2" type="datetime-local" name="deadline" required defaultValue={deadline}/></label>
 <label>Repeat cooldown (hours)<input className="block rounded border p-2" type="number" min="1" max="720" name="hours" required defaultValue={s?.cooldown_hours??24}/></label>
 <label>Verified recipient person IDs (comma separated)<textarea className="block w-full rounded border p-2" name="recipients" defaultValue={(s?.recipient_ids??[]).join(", ")}/></label>
 <label><input type="checkbox" name="enabled" defaultChecked={s?.enabled??false}/> Enable escalation</label>
 <button disabled={!active||!!settings.error} className="rounded-lg bg-forest-950 px-4 py-2 text-white">Save rules</button></form>
 <p className="mt-3 text-sm">Manual and scheduled escalation use verified recipients, notification preferences and cooldown rules.</p>
 {active&&s?.enabled&&overdue&&outstanding>0&&<form action={escalationAction}><input type="hidden" name="edition" value={id}/><input type="hidden" name="operation" value="run"/><button className="mt-3 rounded-lg bg-forest-950 px-4 py-2 text-white">Run escalation</button></form>}</section>
 <section className="rounded-xl border bg-white p-5"><h2 className="text-lg font-semibold">Scheduled processing</h2>
 <p className="mt-2 text-sm">Hourly checks run only when automation is enabled for this edition. Escalation rules must also be enabled. Pausing stops future scheduled attempts; manual escalation remains available.</p>
 <p className="mt-2 font-semibold">{s?.automation_enabled?"Automation enabled":"Automation paused"}</p>
 {s&&<form action={escalationAction} className="mt-3"><input type="hidden" name="edition" value={id}/><input type="hidden" name="operation" value="automation"/><input type="hidden" name="enabled" value={s.automation_enabled?"off":"on"}/><button disabled={!active||(!s.enabled&&!s.automation_enabled)} className="rounded-lg bg-forest-950 px-4 py-2 text-white">{s.automation_enabled?"Pause automation":"Enable hourly automation"}</button></form>}
 <h3 className="mt-4 font-semibold">Recent processing runs</h3><p className="text-sm">Latest 50 scheduled runs.</p>
 {runs.error&&<p role="alert">Processing history unavailable.</p>}
 {!runs.error&&!runs.data?.length&&<p>No scheduled runs recorded.</p>}
 {runs.data?.map(run=><p key={run.id} className="mt-2 text-sm">{reportDate(run.started_at)} SAST · {run.outcome} · {run.notifications_created} notifications created</p>)}
 </section>
 <section className="rounded-xl border bg-white p-5"><h2 className="text-lg font-semibold">Escalation history</h2><p className="text-sm">Latest 100 attempts. Notification creation is not proof of delivery.</p>
 {!history.error&&!history.data?.length&&<p>No attempts recorded.</p>}
 {history.data?.map(h=><p key={h.id} className="mt-2 text-sm">{reportDate(h.created_at)} SAST · {h.recipient_id} · {h.outstanding_count} outstanding · {h.notification_created?"Created":"Suppressed"}</p>)}</section>
 </div></main>;
}
