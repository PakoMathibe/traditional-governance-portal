import Link from "next/link";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {createClient} from "@/lib/supabase/server";
import {verifyOfficialAccess} from "@/lib/auth/official-access";

async function access(){
 const a=await verifyOfficialAccess();
 if(a.status!=="authorised"||a.membership.role_code!=="authority_admin")redirect("/official-access");
 return a;
}
async function appoint(f:FormData){
 "use server";
 await access();
 const v=String(f.get("hearing")??""),reviewer=String(f.get("reviewer")??""),explanation=String(f.get("reason")??"").trim();
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 if(!uuid.test(v)||!uuid.test(reviewer)||explanation.length<10||explanation.length>2000)redirect("/official/land/appeal-reviewers?status=failed");
 const db=await createClient();const {error}=await db.schema("makgotla").rpc("reassign_appeal_reviewer",{v,reviewer,explanation});
 if(error)redirect("/official/land/appeal-reviewers?status=failed");
 revalidatePath("/official/land/appeal-reviewers");revalidatePath("/official/land/appeal-conflicts");redirect("/official/land/appeal-reviewers?status=saved");
}
async function Hearing({id}:{id:string}){
 const db=await createClient();
 const {data,error}=await db.schema("makgotla").rpc("appeal_reviewer_candidates",{v:id});
 const candidates=(data??[]) as {user_id:string;role_title:string}[];
 return <section className="space-y-3 rounded-xl bg-white p-5"><h2 className="font-semibold">Hearing {id}</h2>
 {error?<p role="alert">Unable to load candidates.</p>:candidates.length?<form action={appoint} className="space-y-2"><input type="hidden" name="hearing" value={id}/><label className="block">Replacement reviewer<select name="reviewer" required className="block w-full rounded border p-2"><option value="">Select eligible administrator</option>{candidates.map(c=><option key={c.user_id} value={c.user_id}>{c.role_title} · {c.user_id}</option>)}</select></label><label className="block">Reassignment reason<textarea name="reason" required minLength={10} maxLength={2000} className="block w-full rounded border p-2"/></label><button className="rounded bg-forest-950 px-3 py-2 text-white">Reassign reviewer</button></form>:<p>No eligible replacement available.</p>}</section>;
}
export default async function Page({searchParams}:{searchParams:Promise<{status?:string}>}){
 await access();const db=await createClient();
 const [reg,hist]=await Promise.all([db.schema("makgotla").rpc("appeal_conflict_register"),db.schema("makgotla").rpc("appeal_reassignment_history")]);
 const ids=Array.from(new Set(((reg.data??[]) as {hearing_id:string}[]).map(r=>r.hearing_id)));
 const history=(hist.data??[]) as {hearing_id:string;previous_reviewer:string;new_reviewer:string;reason:string;appointed_at:string}[];
 const status=(await searchParams).status;
 return <main className="min-h-screen bg-[#f7f6f1] p-5"><div className="mx-auto max-w-4xl space-y-4"><Link href="/official/land/appeal-conflicts">← Conflict management</Link><h1 className="text-2xl font-semibold">Independent reviewer appointments</h1><p>A different authority administrator must authorise reassignment. The replacement must submit a fresh conflict declaration.</p>
 {status?<p role="status">{status==="saved"?"Reviewer reassigned.":"Reassignment failed. Check eligibility and permissions."}</p>:null}
 {reg.error||hist.error?<p role="alert">Some records could not be loaded.</p>:null}
 {ids.map(id=><Hearing key={id} id={id}/>)}
 <section className="space-y-2 rounded-xl bg-white p-5"><h2 className="font-semibold">Appointment history</h2>{history.map((h,i)=><p key={i}>{h.hearing_id} · {h.previous_reviewer} → {h.new_reviewer} · {h.reason} · {new Date(h.appointed_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})}</p>)}</section></div></main>;
}