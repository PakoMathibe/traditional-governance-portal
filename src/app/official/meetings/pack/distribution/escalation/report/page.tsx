import Link from "next/link";
import {redirect} from "next/navigation";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
import {createClient} from "@/lib/supabase/server";
import {reportDate} from "@/lib/meeting-pack-distribution-report";
export default async function EscalationReport({searchParams}:{searchParams:Promise<{edition?:string;page?:string}>}){
 const a=await verifyOfficialAccess();
 if(a.status==="unauthenticated")redirect("/official-access");
 if(a.status!=="authorised"||a.membership.role_code!=="authority_admin")redirect("/official?error=unauthorised");
 const q=await searchParams,id=q.edition??"";
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))redirect("/official/meetings/pack/distribution");
 const n=Math.max(1,Math.min(100000,Number.isSafeInteger(Number(q.page))?Number(q.page):1)), size=50, offset=(n-1)*size;
 const db=(await createClient()).schema("makgotla"),authority=a.membership.authority_id;
 const [pub,h,r]=await Promise.all([
 db.from("governance_meeting_pack_publications").select("meeting_title,publication_number").eq("authority_id",authority).eq("id",id).maybeSingle(),
 db.from("pack_escalation_history").select("id,recipient_id,created_at,outstanding_count,notification_created,processing_mode",{count:"exact"}).eq("authority_id",authority).eq("publication_id",id).order("created_at",{ascending:false}).order("id",{ascending:false}).range(offset,offset+size-1),
 db.from("pack_escalation_runs").select("id,started_at,outcome,notifications_created",{count:"exact"}).eq("authority_id",authority).eq("publication_id",id).order("started_at",{ascending:false}).order("id",{ascending:false}).range(offset,offset+size-1)
 ]);
 if(pub.error||!pub.data)return <main className="p-6">Edition unavailable.</main>;
 const path="/official/meetings/pack/distribution/escalation/report",url=(p:number)=>path+"?edition="+id+"&page="+p;
 const next=(h.count??0)>offset+size||(r.count??0)>offset+size;
 return <main className="min-h-screen bg-[#f7f6f1] p-5 text-stone-800"><div className="mx-auto max-w-5xl space-y-5">
 <Link href={"/official/meetings/pack/distribution/escalation?edition="+id}>← Escalation management</Link>
 <header className="rounded-xl border bg-white p-5"><p className="text-xs font-semibold uppercase tracking-wide text-forest-800">Governance administration · S79</p><h1 className="text-2xl font-semibold text-forest-950">Escalation reporting</h1><p>{pub.data.meeting_title} · Edition {pub.data.publication_number}</p><p className="mt-2 text-sm">History is scoped to this edition. Notification creation does not confirm delivery or resolution.</p></header>
 <section className="rounded-xl border bg-white p-5"><h2 className="text-lg font-semibold">Processing summary</h2>
 {(h.error||r.error)&&<p role="alert">Some history could not be loaded. Refresh before relying on the figures.</p>}
 <div className="mt-3 grid gap-3 sm:grid-cols-2"><div className="rounded-lg bg-stone-50 p-4">Recipient attempts<p className="text-2xl font-semibold">{h.error?"Unavailable":h.count??0}</p></div><div className="rounded-lg bg-stone-50 p-4">Scheduled runs<p className="text-2xl font-semibold">{r.error?"Unavailable":r.count??0}</p></div></div>
 <Link className="mt-4 inline-block font-semibold underline" href={path+"/export?edition="+id}>Export recipient history CSV</Link></section>
 <section className="rounded-xl border bg-white p-5"><h2 className="text-lg font-semibold">Recipient attempts</h2>
 {h.error?<p>History unavailable.</p>:!h.data?.length?<p>No attempts on this page.</p>:h.data.map(x=><article key={x.id} className="mt-3 rounded-lg border p-3"><p className="font-semibold">Recipient {x.recipient_id}</p><p className="text-sm">{reportDate(x.created_at)} SAST · {x.processing_mode} · {x.outstanding_count} outstanding · {x.notification_created?"Notification created":"Suppressed"}</p></article>)}</section>
 <section className="rounded-xl border bg-white p-5"><h2 className="text-lg font-semibold">Scheduled processing runs</h2>
 {r.error?<p>Runs unavailable.</p>:!r.data?.length?<p>No runs on this page.</p>:r.data.map(x=><article key={x.id} className="mt-3 rounded-lg border p-3"><p>{reportDate(x.started_at)} SAST · {x.outcome} · {x.notifications_created} notifications created</p></article>)}</section>
 <nav className="flex items-center gap-4" aria-label="History pagination">{n>1&&<Link href={url(n-1)} className="underline">Previous</Link>}<span>Page {n}</span>{next&&<Link href={url(n+1)} className="underline">Next</Link>}</nav>
 </div></main>;
}
