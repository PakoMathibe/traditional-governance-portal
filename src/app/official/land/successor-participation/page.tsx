import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { inviteAction } from "./actions";
export default async function Participation({searchParams}:{searchParams:Promise<{status?:string}>}){
 const access=await verifyOfficialAccess();
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin") redirect("/official-access");
 const db=await createClient(), a=access.membership.authority_id;
 const [reviews,invites]=await Promise.all([
 db.schema("makgotla").from("successor_evidence_reviews").select("appeal_id,person_id").eq("authority_id",a).eq("decision","approved").limit(1000),
 db.schema("makgotla").from("successor_participation").select("*").eq("authority_id",a).limit(1000)]);
 const status=(await searchParams).status;
 return <main className="min-h-screen bg-[#f7f6f1] p-5"><div className="mx-auto max-w-4xl space-y-4">
 <Link href="/official/land/successor-readiness">← Successor evidence review</Link>
 <h1 className="text-2xl font-semibold">Beneficiary participation</h1>
 <p>Invite the verified proposed successor to respond. Consent is not a transfer of legal rights.</p>
 {status?<p role="status">{status==="saved"?"Invitation recorded.":"Unable to invite. Check prerequisites and deadline."}</p>:null}
 {reviews.error||invites.error?<p role="alert">Unable to load participation records.</p>:null}
 {(reviews.data??[]).map(r=>{const i=(invites.data??[]).find(x=>x.appeal_id===r.appeal_id);return <section key={r.appeal_id} className="space-y-2 rounded-xl bg-white p-5">
 <h2 className="font-semibold">Appeal {r.appeal_id}</h2><p>Successor: {r.person_id}</p>
 {i?<><p>Deadline: {i.deadline}</p><p>Invitation: {i.invitation_note}</p><p>Response: {i.response??"Pending"}</p>{i.response_note?<p>{i.response_note}</p>:null}</>:!invites.error?<form action={inviteAction} className="space-y-2">
 <input type="hidden" name="id" value={r.appeal_id}/>
 <label className="block">Response deadline (UTC)<input type="datetime-local" name="deadline" required className="w-full rounded border p-2"/></label>
 <label className="block">Invitation message<textarea name="note" required minLength={10} maxLength={4000} className="w-full rounded border p-2"/></label>
 <button className="rounded bg-forest-950 px-4 py-2 text-white">Invite successor</button></form>:null}
 </section>})}
 {!reviews.error&&(reviews.data??[]).length===0?<p>No approved successor assessments.</p>:null}
 <p><Link href="/official/land/family-register">Manage succession family register →</Link></p>
 <p>Successors can respond at <Link href="/successor-invitations">My successor invitations</Link>.</p>
 </div></main>;
}
