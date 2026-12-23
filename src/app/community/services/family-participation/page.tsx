import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { submitFamilyResponse } from "./actions";

type Hearing={reference:string;scheduled_at:string;venue:string|null;status:string};
type Invitation={id:string;role:string;response:string|null;statement:string|null;submitted_at:string|null;hearings:Hearing[]};
const field="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm";
const button="rounded-lg bg-forest-950 px-4 py-2 text-sm font-semibold text-white";
export default async function FamilyPage({searchParams}:{searchParams:Promise<{status?:string}>}){
 const db=await createClient();
 const {data:{user},error:authError}=await db.auth.getUser();
 if(authError||!user)redirect("/login");
 const {data,error}=await db.schema("makgotla").rpc("family_invitations");
 const invitations=(data??[]) as Invitation[];
 const {status}=await searchParams;
 return <main className="min-h-screen bg-[#f7f6f1]"><div className="mx-auto max-w-4xl space-y-5 px-5 py-8">
  <Link href="/community/services/land" className="text-sm font-semibold text-forest-800">← Land and PTO</Link>
  <h1 className="text-2xl font-semibold text-forest-950">Family succession participation</h1>
  <p className="text-sm text-stone-600">Invitations are shown only for your verified person record. A response records your position; it does not determine legal entitlement.</p>
  {status&&<p role="status" className="rounded-lg bg-white p-4 text-sm">{status==="submitted"?"Your response has been submitted.":"Your response could not be submitted. Check the invitation and try again."}</p>}
  {error?<p role="alert" className="text-red-800">Invitations could not be loaded. Please try again.</p>:invitations.length===0?<p className="rounded-xl bg-white p-5 text-sm">No active invitations are available for your verified account.</p>:invitations.map(i=><section key={i.id} className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5">
   <h2 className="font-semibold text-forest-950">Invitation · {i.role.replaceAll("_"," ")}</h2>
   <p className="text-xs text-stone-500">Reference: {i.id}</p>
   {i.hearings.map((h,n)=><div key={n} className="rounded-lg bg-stone-50 p-3 text-sm"><strong>{h.reference}</strong><p>{new Date(h.scheduled_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})} · {h.status}</p>{h.venue&&<p>{h.venue}</p>}</div>)}
   {i.response?<div className="rounded-lg bg-emerald-50 p-3 text-sm"><p>Submitted position: {i.response.replaceAll("_"," ")}</p><p className="whitespace-pre-wrap">{i.statement}</p></div>:
   <form action={submitFamilyResponse} className="space-y-3">
    <input type="hidden" name="participantId" value={i.id}/>
    <label className="block text-sm">Your position<select name="response" required defaultValue="" className={field}><option value="">Select position</option><option value="consents">Consent</option><option value="objects">Object</option><option value="no_position">No position</option><option value="not_applicable">Not applicable</option></select></label>
    <label className="block text-sm">Statement or reasons<textarea name="statement" required minLength={2} maxLength={4000} rows={4} className={field}/></label>
    <p className="text-xs text-stone-600">Your response will be submitted to the authority and cannot be edited here after submission.</p>
    <button className={button}>Submit response</button>
   </form>}
  </section>)}
 </div></main>;
}
