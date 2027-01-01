import Link from "next/link";
import {redirect} from "next/navigation";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
import {createClient} from "@/lib/supabase/server";
import {saveOfficialNotificationPreference} from "./actions";
export default async function OfficialNotificationPreferences({searchParams}:{searchParams:Promise<{status?:string}>}){
 const access=await verifyOfficialAccess();
 if(access.status==="unauthenticated")redirect("/official-access");
 if(access.status!=="authorised"||!("membership" in access))redirect("/official?error=unauthorised");
 const supabase=await createClient(),{data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user)redirect("/official-access");
 const db=supabase.schema("makgotla");
 const [authorityResult,prefResult,params]=await Promise.all([
  db.from("traditional_authorities").select("name").eq("id",access.membership.authority_id).maybeSingle(),
  db.from("official_notification_preferences").select("in_app_enabled").eq("authority_id",access.membership.authority_id).eq("user_id",user.id).eq("category","case_assignment").maybeSingle(),
  searchParams
 ]);
 const enabled=prefResult.data?.in_app_enabled??true;
 const error=Boolean(authorityResult.error||prefResult.error);
 const status=params.status==="saved"?"Your notification preferences have been saved.":params.status==="error"?"Your preference could not be saved. Please try again.":null;
 return <main className="min-h-screen bg-[#f7f6f1] p-5 text-stone-800"><div className="mx-auto max-w-3xl space-y-5">
  <Link href="/official/notifications" className="text-sm font-semibold text-forest-800">← Notification centre</Link>
  <header className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-700">Your official account</p><h1 className="mt-2 text-2xl font-semibold tracking-tight text-forest-950 sm:text-3xl">Notification preferences</h1><p className="mt-2 text-sm leading-6 text-stone-600">Control in-app case-assignment updates for your active appointment at {authorityResult.data?.name??"your traditional authority"}.</p></header>
  {status?<p role={params.status==="error"?"alert":"status"} className="rounded-xl border border-stone-200 bg-white p-4 text-sm">{status}</p>:null}
  {error?<p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Preference information could not be loaded. Refresh the page before changing a setting.</p>:null}
  <section className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-7"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold text-forest-950">Case assignment notifications</h2><p className="mt-1 max-w-xl text-sm leading-6 text-stone-600">Assignment, reassignment and removal notices sent to your official case inbox.</p></div><span className="rounded-full bg-cream-100 px-3 py-1 text-xs font-semibold text-forest-800">In-app</span></div>
   <form action={saveOfficialNotificationPreference} className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-stone-100 pt-5"><input type="hidden" name="category" value="case_assignment"/><label className="flex items-center gap-3 text-sm font-medium text-stone-800"><input type="checkbox" name="enabled" defaultChecked={enabled} disabled={error} className="h-4 w-4 accent-emerald-800"/> Receive case-assignment notifications</label><button disabled={error} className="rounded-lg bg-forest-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest-800 disabled:cursor-not-allowed disabled:opacity-50">Save preference</button></form>
  </section>
  <section className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-7"><h2 className="font-semibold text-forest-950">External delivery</h2><p className="mt-2 text-sm leading-6 text-stone-600">Email and SMS delivery are not enabled yet. They will remain off until a delivery provider, verified destination, explicit consent, opt-out handling and delivery receipts are in place.</p><div className="mt-5 grid gap-3 sm:grid-cols-2"><div className="rounded-xl border border-stone-200 bg-stone-50 p-4"><p className="text-sm font-semibold text-stone-800">Email</p><p className="mt-1 text-xs text-stone-500">Not configured · no messages sent</p></div><div className="rounded-xl border border-stone-200 bg-stone-50 p-4"><p className="text-sm font-semibold text-stone-800">SMS</p><p className="mt-1 text-xs text-stone-500">Not configured · no messages sent</p></div></div></section>
  <p className="text-xs leading-5 text-stone-500">These preferences affect notification visibility only. They do not change case assignment, official duties, deadlines or governance decisions.</p>
 </div></main>;
}
