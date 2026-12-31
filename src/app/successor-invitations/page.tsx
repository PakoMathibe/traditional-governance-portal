import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { respondAction } from "./actions";

type SuccessorInvitation={appeal_id:string;invitation_note:string;deadline:string;response:string|null;response_note:string|null};
export default async function Invitations({searchParams}:{searchParams:Promise<{status?:string}>}){
 const db=await createClient();
 const {data:{user}}=await db.auth.getUser();
 if(!user)redirect("/login");
 const {data,error}=await db.schema("makgotla").rpc("my_successor_invitations");
 const status=(await searchParams).status;
 const invitations=(data??[]) as SuccessorInvitation[];
 return <main className="min-h-screen bg-[#f7f6f1] p-5"><div className="mx-auto max-w-3xl space-y-4">
 <div className="flex flex-wrap items-center justify-between gap-3"><Link href="/">← Portal home</Link><Link className="font-medium text-green-900 underline" href="/family-succession-invitations">Family succession invitations →</Link></div>
 <h1 className="text-2xl font-semibold">My successor invitations</h1>
 <p>Respond to invitations linked to your verified personal account. Consent does not transfer legal rights.</p>
 {status?<p role="status">{status==="saved"?"Response recorded.":"Unable to respond. Check the deadline and account link."}</p>:null}
 {error?<p role="alert">Unable to load invitations.</p>:null}
 {!error&&(data??[]).length===0?<p>No invitations available.</p>:null}
 {invitations.map(r=><section key={r.appeal_id} className="space-y-2 rounded-xl bg-white p-5">
 <h2 className="font-semibold">Appeal {r.appeal_id}</h2><p>{r.invitation_note}</p><p>Deadline: {r.deadline}</p>
 {r.response?<><p>Response: {r.response}</p><p>{r.response_note}</p></>:<form action={respondAction} className="space-y-2">
 <input type="hidden" name="id" value={r.appeal_id}/>
 <label className="block">Response<select name="answer" className="w-full rounded border p-2"><option value="consent">Consent</option><option value="objection">Object</option></select></label>
 <label className="block">Reasons<textarea name="note" required minLength={10} maxLength={4000} className="w-full rounded border p-2"/></label>
 <button className="rounded bg-forest-950 px-4 py-2 text-white">Submit response</button></form>}
 </section>)}
 </div></main>;
}
