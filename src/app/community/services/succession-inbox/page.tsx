import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { acknowledgeNotice, acknowledgeAppealDecision } from "./actions";

type PublishedDecision={id:string;finding:string;decision:string;reasons:string;published_at:string|null};
type Notice={id:string;event_type:string;message:string;created_at:string;read_at:string|null};\ntype AppealPublication={appeal_id:string;published_at:string;acknowledged_at:string|null};\ntype AppealOutcome={id:string;outcome:string|null;reasons:string|null};
export default async function SuccessionInbox(){
 const db=await createClient();
 const {data:{user},error:authError}=await db.auth.getUser();
 if(authError||!user)redirect("/login");
 const {data,error}=await db.schema("makgotla").from("succession_notifications")
  .select("id,event_type,message,created_at,read_at").order("created_at",{ascending:false}).limit(100);
 const notices=(data??[]) as Notice[];\n const [pub,appealsResult]=await Promise.all([db.schema("makgotla").from("appeal_decision_publications").select("appeal_id,published_at,acknowledged_at").order("published_at",{ascending:false}).limit(100),db.schema("makgotla").from("succession_decision_appeals").select("id,outcome,reasons").eq("status","decided").limit(100)]);\n const publications=(pub.data??[]) as AppealPublication[],appealOutcomes=(appealsResult.data??[]) as AppealOutcome[];
 const published=await db.schema("makgotla").from("succession_hearing_decisions").select("id,finding,decision,reasons,published_at").eq("status","published").order("published_at",{ascending:false}).limit(100);
 const decisions=(published.data??[]) as PublishedDecision[];
 return <main className="min-h-screen bg-[#f7f6f1]">
 <header className="border-b border-stone-200 bg-white"><div className="mx-auto max-w-4xl px-5 py-5">
 <Link href="/community/services/land" className="text-sm font-semibold text-forest-800">← Land services</Link>
 <h1 className="mt-2 text-2xl font-semibold text-forest-950">Succession notifications</h1>
 <p className="mt-1 text-sm text-stone-600">Hearing invitations, outcomes and issue updates for your verified person record.</p>
 </div></header>
 <section className="mx-auto max-w-4xl space-y-3 px-5 py-8">
 <Link href="/community/services/succession-appeals" className="inline-block font-semibold text-forest-800">Submit or view decision appeals →</Link>
 <h2 className="text-lg font-semibold">Published hearing decisions</h2>
 {published.error?<p role="alert">Decisions could not be loaded.</p>:decisions.length===0?<p className="text-sm text-stone-600">No published decisions.</p>:decisions.map(d=><article key={d.id} className="space-y-2 rounded-xl border border-stone-200 bg-white p-5"><p className="text-xs text-stone-500">{d.published_at?new Date(d.published_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"}):""}</p><p><b>Finding:</b> {d.finding}</p><p><b>Decision:</b> {d.decision}</p><p><b>Reasons:</b> {d.reasons}</p></article>)}
 <h2 className="text-lg font-semibold">Published appeal outcomes</h2>\n {pub.error||appealsResult.error?<p role="alert">Appeal publication records could not be loaded.</p>:publications.length===0?<p className="text-sm text-stone-600">No published appeal outcomes.</p>:publications.map(p=>{const outcome=appealOutcomes.find(a=>a.id===p.appeal_id);return <article key={p.appeal_id} className="space-y-2 rounded-xl border border-stone-200 bg-white p-5"><p className="text-xs text-stone-500">Published {new Date(p.published_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})}</p><p className="font-semibold">Appeal outcome: {outcome?.outcome??"Decision recorded"}</p><p>{outcome?.reasons??"The decision is available. Contact the authority office if you require a copy."}</p>{p.acknowledged_at?<p className="text-sm">Acknowledged {new Date(p.acknowledged_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})}</p>:<form action={acknowledgeAppealDecision}><input type="hidden" name="id" value={p.appeal_id}/><button className="rounded-lg bg-forest-950 px-3 py-2 text-sm text-white">Acknowledge receipt</button></form>}</article>})}\n <h2 className="text-lg font-semibold">Notifications</h2>
 {error?<p role="alert">Notifications could not be loaded. Please try again.</p>:notices.length===0?<p className="rounded-xl bg-white p-5">No notifications yet.</p>:notices.map(n=><article key={n.id} className="rounded-xl border border-stone-200 bg-white p-5">
 <div className="flex flex-wrap justify-between gap-2"><h2 className="font-semibold text-forest-950 capitalize">{n.event_type.replaceAll("_"," ")}</h2><span className="text-xs text-stone-600">{n.read_at?"Read":"Unread"}</span></div>
 <p className="mt-2 text-sm">{n.message}</p><p className="mt-2 text-xs text-stone-500">{new Date(n.created_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})}</p>
 {!n.read_at?<form action={acknowledgeNotice} className="mt-3"><input type="hidden" name="id" value={n.id}/><button className="rounded-lg bg-forest-950 px-3 py-2 text-sm text-white">Mark as read</button></form>:null}
 </article>)}
 </section></main>;
}
