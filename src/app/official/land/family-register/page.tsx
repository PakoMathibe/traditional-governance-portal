import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { familyAction } from "./actions";
export default async function FamilyRegister({searchParams}:{searchParams:Promise<{status?:string}>}){
 const access=await verifyOfficialAccess();
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin") redirect("/official-access");
 const a=access.membership.authority_id, db=await createClient();
 const [rows,appeals,people]=await Promise.all([
 db.schema("makgotla").from("succession_family_participants").select("*").eq("authority_id",a).limit(1000),
 db.schema("makgotla").from("succession_decision_appeals").select("id").eq("authority_id",a).limit(1000),
 db.schema("makgotla").from("people").select("id,legal_first_name,legal_surname").eq("authority_id",a).limit(1000)
 ]);
 const status=(await searchParams).status;
 return <main className="min-h-screen bg-[#f7f6f1] p-5"><div className="mx-auto max-w-4xl space-y-4">
 <div className="flex flex-wrap items-center justify-between gap-3"><Link href="/official/land/successor-participation">← Beneficiary participation</Link><Link className="font-medium text-green-900 underline" href="/official/land/family-objections">Family objections &amp; readiness →</Link></div>
 <h1 className="text-2xl font-semibold">Succession family register</h1>
 <p>Nominate family participants for independent relationship review. Verification does not establish inheritance rights.</p>
 {status?<p role="status">{status==="saved"?"Record saved.":"Unable to save. Check the details and reviewer permissions."}</p>:null}
 {rows.error||appeals.error||people.error?<p role="alert">Unable to load all register data.</p>:null}
 {!appeals.error&&!people.error?<form action={familyAction} className="space-y-3 rounded-xl bg-white p-5">
 <input type="hidden" name="action" value="nominate"/>
 <h2 className="font-semibold">Nominate participant</h2>
 <label className="block">Appeal<select required name="appeal" className="block w-full rounded border p-2"><option value="">Select appeal</option>{appeals.data?.map(x=><option key={x.id} value={x.id}>{x.id}</option>)}</select></label>
 <label className="block">Person<select required name="person" className="block w-full rounded border p-2"><option value="">Select person</option>{people.data?.map(x=><option key={x.id} value={x.id}>{x.legal_first_name} {x.legal_surname} · {x.id}</option>)}</select></label>
 <label className="block">Relationship<input required minLength={3} maxLength={1000} name="relationship" className="block w-full rounded border p-2"/></label>
 <label className="block">Evidence reference and explanation<textarea required minLength={10} maxLength={4000} name="evidence" className="block w-full rounded border p-2"/></label>
 <button className="rounded bg-green-950 px-4 py-2 text-white">Submit nomination</button></form>:null}
 {(rows.data??[]).map(r=><section key={r.id} className="space-y-2 rounded-xl bg-white p-5">
 <h2 className="font-semibold">Participant {r.person_id}</h2><p>Appeal: {r.appeal_id}</p><p>Relationship: {r.relationship}</p><p>Evidence: {r.evidence_note}</p><p>Status: {r.status}</p>
 {r.review_note?<p>Review: {r.review_note}</p>:null}
 {r.status==="pending"?<form action={familyAction} className="space-y-2">
 <input type="hidden" name="id" value={r.id}/>
 <label className="block">Independent review note<textarea required minLength={10} maxLength={4000} name="note" className="block w-full rounded border p-2"/></label>
 <button name="action" value="verified" className="rounded bg-green-950 px-3 py-2 text-white">Verify</button>{" "}
 <button name="action" value="rejected" className="rounded border px-3 py-2">Reject</button>
 </form>:null}</section>)}
 </div></main>;
}
