import Link from "next/link";
import {redirect} from "next/navigation";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
import {createClient} from "@/lib/supabase/server";
import {distributionReport,reportDate} from "@/lib/meeting-pack-distribution-report";
import {sendReminders} from "./actions";
export default async function FollowUp({searchParams}:{searchParams:Promise<{edition?:string;status?:string;count?:string}>}){
 const a=await verifyOfficialAccess();if(a.status==="unauthenticated")redirect("/official-access");
 if(a.status!=="authorised"||a.membership.role_code!=="authority_admin")redirect("/official?error=unauthorised");
 const q=await searchParams,back="/official/meetings/pack/distribution";
 if(!q.edition)return <main className="p-6"><Link href={back}>Select an edition in the tracker</Link></main>;
 let report:Awaited<ReturnType<typeof distributionReport>>;
 try{report=await distributionReport(a.membership.authority_id,q.edition);}catch{return <main className="p-6"><p role="alert">Could not load follow-up data.</p><Link href={back}>Back to tracker</Link></main>;}
 if(!report)return <main className="p-6">Edition not found. <Link href={back}>Back</Link></main>;
 const db=await createClient();
 const {data:history,error}=await db.schema("makgotla").from("governance_meeting_pack_reminders").select("id,person_id,created_at,notification_created").eq("authority_id",a.membership.authority_id).eq("publication_id",q.edition).order("created_at",{ascending:false}).limit(100);
 const {data:events,error:eventError}=await db.schema("makgotla").from("governance_meeting_pack_publication_events").select("event_type").eq("authority_id",a.membership.authority_id).eq("publication_id",q.edition).in("event_type",["withdrawn","superseded"]);
 const active=!eventError&&!(events?.length),outstanding=report.rows.filter(r=>!r.complete);
 return <main className="min-h-screen bg-stone-50 p-5 text-stone-800"><div className="mx-auto max-w-4xl space-y-5">
 <Link href={back+"?edition="+encodeURIComponent(q.edition)}>← Distribution tracker</Link>
 <header className="rounded-xl border bg-white p-5"><p className="text-xs font-semibold uppercase">Governance administration</p><h1 className="mt-2 text-2xl font-semibold">Distribution follow-up</h1><p>{report.pub.meeting_title} · Edition {report.pub.publication_number}</p></header>
 {q.status==="sent"&&<p role="status" className="rounded-lg bg-white p-4">Reminder operation completed. {Number(q.count)||0} in-app notifications created. Preferences and the 24-hour cooldown may suppress reminders.</p>}
 {q.status==="failed"&&<p role="alert">Reminder operation failed. The edition may no longer be active.</p>}
 <section className="rounded-xl border bg-white p-5"><h2 className="text-lg font-semibold">Outstanding acknowledgements</h2><p>{outstanding.length} recipients outstanding.</p>
 <p className="mt-2 text-sm">Reminders target verified recipients with incomplete acknowledgements. Notification preferences apply. At most one attempt per recipient per edition every 24 hours.</p>
 {!active&&<p role="alert">Only active editions can receive reminders.</p>}
 {active&&outstanding.length>0&&<form action={sendReminders} className="mt-4"><input type="hidden" name="edition" value={q.edition}/><button className="rounded-lg bg-forest-950 px-4 py-2 text-white">Send in-app reminders</button></form>}
 {outstanding.map(r=><p key={r.person} className="mt-2 text-sm">{r.person} · {r.receipt?"Receipt acknowledged":"Receipt outstanding"} · {r.papers}/{report.required} papers</p>)}</section>
 <section className="rounded-xl border bg-white p-5"><h2 className="text-lg font-semibold">Recent reminder history</h2><p className="text-sm">Latest 100 attempts. Created does not mean read or externally delivered.</p>
 {error&&<p role="alert">History could not be loaded.</p>}{!error&&!history?.length&&<p>No reminder attempts recorded.</p>}
 {history?.map(h=><p key={h.id} className="mt-2 text-sm">{reportDate(h.created_at)} SAST · {h.person_id} · {h.notification_created?"In-app notification created":"Suppressed by preferences"}</p>)}</section>
 </div></main>;
}
