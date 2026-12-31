import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { saveMinutes, proposeResolution, decideResolution } from "./actions";

const field="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm";
const button="rounded-lg bg-forest-950 px-4 py-2 text-sm font-semibold text-white";
const messages:Record<string,string>={saved:"Minutes saved.",proposed:"Resolution proposed.",decided:"Decision recorded.",invalid:"Check the submitted details.",error:"The record could not be saved."};
export default async function Minutes({searchParams}:{searchParams:Promise<{status?:string}>}){
 const a=await verifyOfficialAccess();
 if(a.status==="unauthenticated")redirect("/official-access");
 if(a.status!=="authorised"||a.membership.role_code!=="authority_admin")redirect("/official?error=unauthorised");
 const db=await createClient(), authority=a.membership.authority_id;
 const [mr,rr]=await Promise.all([
 db.schema("makgotla").from("governance_meetings").select("id,body_id,title,meeting_status,starts_at,minutes").eq("authority_id",authority).eq("meeting_status","held").order("starts_at",{ascending:false}).limit(200),
 db.schema("makgotla").from("governance_resolutions").select("id,meeting_id,title,resolution_text,resolution_number,resolution_status,decision_notes").eq("authority_id",authority).order("created_at",{ascending:false}).limit(2000)
 ]);
 const status=(await searchParams).status;
 return <main className="min-h-screen bg-[#f7f6f1] text-stone-800"><header className="border-b bg-white"><div className="mx-auto max-w-4xl px-5 py-5"><Link href="/official/meetings" className="font-semibold text-forest-800">← Meetings register</Link><h1 className="mt-3 text-2xl font-bold text-forest-950">Minutes and resolutions</h1><p className="text-sm text-stone-600">Record minutes and decisions for held meetings.</p></div></header>
 <div className="mx-auto max-w-4xl space-y-5 px-5 py-6">
 {status&&messages[status]&&<p role="status" className="rounded-lg bg-white p-3">{messages[status]}</p>}
 {(mr.error||rr.error)&&<p role="alert">Meeting records could not be loaded.</p>}
 {!mr.error&&!mr.data?.length&&<p>No held meetings available.</p>}
 {mr.data?.map(m=><section key={m.id} className="space-y-4 rounded-xl border bg-white p-5">
 <h2 className="text-lg font-semibold">{m.title}</h2><p className="text-sm">{new Date(m.starts_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})}</p>
 <form action={saveMinutes} className="space-y-2"><input type="hidden" name="meetingId" value={m.id}/><label className="block">Meeting minutes<textarea name="minutes" rows={6} maxLength={30000} defaultValue={m.minutes??""} className={field}/></label><button className={button}>Save minutes</button></form>
 <h3 className="font-semibold">Resolutions</h3>
 {rr.data?.filter(r=>r.meeting_id===m.id).map(r=><article key={r.id} className="space-y-2 rounded-lg border p-3"><p className="font-semibold">{r.resolution_number? r.resolution_number+" · ":""}{r.title}</p><p className="text-sm capitalize">{r.resolution_status}</p><p className="whitespace-pre-wrap text-sm">{r.resolution_text}</p>{r.decision_notes&&<p className="text-sm">Decision notes: {r.decision_notes}</p>}
 {r.resolution_status==="proposed"&&<form action={decideResolution} className="space-y-2"><input type="hidden" name="resolutionId" value={r.id}/><label className="block">Decision<select name="decision" required className={field}><option value="">Select decision</option>{["approved","rejected","deferred","withdrawn"].map(s=><option key={s} value={s}>{s}</option>)}</select></label><label className="block">Decision notes<textarea name="notes" maxLength={4000} className={field}/></label><button className={button}>Record decision</button></form>}
 </article>)}
 <details className="rounded-lg bg-stone-50 p-3"><summary className="cursor-pointer font-semibold">Propose resolution</summary><form action={proposeResolution} className="mt-3 space-y-2"><input type="hidden" name="meetingId" value={m.id}/><label className="block">Title<input name="title" required minLength={2} maxLength={180} className={field}/></label><label className="block">Resolution number (optional)<input name="number" maxLength={100} className={field}/></label><label className="block">Resolution text<textarea name="resolution" required minLength={2} maxLength={10000} rows={4} className={field}/></label><button className={button}>Propose resolution</button></form></details>
 </section>)}
 <Link href="/official/resolutions" className="font-semibold text-forest-800">Track approved resolution implementation →</Link>
 </div></main>;
}
