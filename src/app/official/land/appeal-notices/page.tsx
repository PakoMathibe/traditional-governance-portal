import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { issueHearingNotices, recordNoticeService } from "./actions";
type Hearing={id:string;appeal_id:string;scheduled_at:string;venue:string;status:string;minimum_notice_hours:number};
type Notice={id:string;hearing_id:string;person_id:string;recipient_type:string;channel:string;status:string;issued_at:string|null;served_at:string|null;proof_reference:string|null;failure_reason:string|null};
export default async function AppealNotices({searchParams}:{searchParams:Promise<{status?:string}>}){
 const access=await verifyOfficialAccess();if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official-access");
 const db=await createClient(),a=access.membership.authority_id;
 const [hr,nr]=await Promise.all([
  db.schema("makgotla").from("succession_appeal_hearings").select("id,appeal_id,scheduled_at,venue,status,minimum_notice_hours").eq("authority_id",a).order("scheduled_at",{ascending:true}).limit(500),
  db.schema("makgotla").from("appeal_hearing_notices").select("id,hearing_id,person_id,recipient_type,channel,status,issued_at,served_at,proof_reference,failure_reason").eq("authority_id",a).order("created_at",{ascending:false}).limit(2000)
 ]);
 const hearings=(hr.data??[]) as Hearing[],notices=(nr.data??[]) as Notice[],status=(await searchParams).status;
 const field="mt-1 w-full rounded border border-stone-300 p-2";
 return <main className="min-h-screen bg-[#f7f6f1] p-5"><div className="mx-auto max-w-5xl space-y-5">
 <Link href="/official/land/appeal-hearings" className="font-semibold text-forest-800">← Appeal hearings</Link>
 <h1 className="text-2xl font-semibold text-forest-950">Hearing notices and proof of service</h1>
 <p className="text-sm text-stone-600">Issue a notice register for the appellant, verified family participants and invited witnesses. A verified Makgotla account receives an in-app notice; recipients without a verified account require manual service and recorded proof. This workspace does not send email or SMS.</p>
 {status?<p role="status">{status==="saved"?"Notice register updated.": "Unable to update the notice register. Check the recipient, proof reference and hearing status."}</p>:null}
 {hr.error||nr.error?<p role="alert">Notice information could not be loaded. Confirm the migration has been applied.</p>:null}
 {hearings.length===0?<p>No hearings are currently recorded.</p>:hearings.map(h=>{const rows=notices.filter(n=>n.hearing_id===h.id);return <section key={h.id} className="space-y-3 rounded-xl bg-white p-5">
 <h2 className="font-semibold">Appeal {h.appeal_id}</h2><p className="text-sm">Hearing: {h.status} · {new Date(h.scheduled_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})} · {h.venue}</p><p className="text-sm">Minimum notice period: {h.minimum_notice_hours} hours</p>
 {h.status==="scheduled"?<form action={issueHearingNotices}><input type="hidden" name="id" value={h.id}/><button className="rounded bg-forest-950 px-4 py-2 text-white">{rows.length?"Refresh notice register":"Issue hearing notices"}</button></form>:null}
 {rows.length===0?<p className="text-sm text-amber-800">No notices issued yet.</p>:<div className="space-y-3">{rows.map(n=><article key={n.id} className="rounded border border-stone-200 p-3 text-sm space-y-2">
 <p><b>{n.recipient_type.replaceAll("_"," ")}</b> · Person {n.person_id}</p><p>Channel: {n.channel} · Status: {n.status}</p><p>Issued: {n.issued_at?new Date(n.issued_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"}):"Not issued"}</p>
 {n.served_at?<p>Served: {new Date(n.served_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})} · Proof: {n.proof_reference}</p>:null}
 {n.failure_reason?<p>Failure: {n.failure_reason}</p>:null}
 {h.status==="scheduled"&&n.status!=="served"&&n.status!=="acknowledged"?<details><summary className="cursor-pointer font-semibold">Record manual service or failed delivery</summary>
 <form action={recordNoticeService} className="mt-2 space-y-2"><input type="hidden" name="id" value={n.id}/>
 <label className="block">Outcome<select name="result" className={field}><option value="served">Served</option><option value="failed">Failed</option></select></label>
 <label className="block">Proof reference (for service) / failure reason<textarea name="reference" required minLength={3} maxLength={1000} className={field}/></label>
 <button className="rounded bg-forest-950 px-3 py-2 text-white">Save service record</button></form></details>:null}
 </article>)}</div>}
 </section>})}
 </div></main>;
}