import Link from "next/link";
import {redirect} from "next/navigation";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
import {createClient} from "@/lib/supabase/server";
import {saveOfficialChannelConsent,saveOfficialNotificationPreference} from "./actions";
type ConsentRow={channel:string;is_granted:boolean;terms_version:string;granted_at:string|null;revoked_at:string|null;identity_updated_at:string|null};
function mask(value:string|null|undefined){if(!value)return "Not provided";const at=value.indexOf("@");if(at>0)return value.slice(0,1)+"•••"+value.slice(at);return value.length>4?value.slice(0,2)+"••••"+value.slice(-2):"••••";}
export default async function OfficialNotificationPreferences({searchParams}:{searchParams:Promise<{status?:string}>}){
 const access=await verifyOfficialAccess();
 if(access.status==="unauthenticated")redirect("/official-access");
 if(access.status!=="authorised"||!("membership" in access))redirect("/official?error=unauthorised");
 const supabase=await createClient(),{data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user)redirect("/official-access");
 const db=supabase.schema("makgotla");
 const [authorityResult,prefResult,consentResult,params]=await Promise.all([
  db.from("traditional_authorities").select("name").eq("id",access.membership.authority_id).maybeSingle(),
  db.from("official_notification_preferences").select("in_app_enabled").eq("authority_id",access.membership.authority_id).eq("user_id",user.id).eq("category","case_assignment").maybeSingle(),
  db.from("official_notification_channel_consents").select("channel,is_granted,terms_version,granted_at,revoked_at,identity_updated_at").eq("authority_id",access.membership.authority_id).eq("user_id",user.id).eq("category","case_assignment"),
  searchParams
 ]);
 const enabled=prefResult.data?.in_app_enabled??true,loadError=Boolean(authorityResult.error||prefResult.error||consentResult.error);
 const consents=(consentResult.data??[]) as ConsentRow[];
 const email=Boolean(user.email&&user.email_confirmed_at),sms=Boolean(user.phone&&user.phone_confirmed_at);
 const state=(channel:string)=>consents.find(c=>c.channel===channel);
 const status=params.status==="saved"?"Your in-app preference has been saved.":params.status==="consent-saved"?"Your channel consent has been updated.":params.status==="unverified"?"Verify this email address or mobile number in your account before granting consent.":params.status==="consent-error"?"Your consent setting could not be updated. Please try again.":params.status==="error"?"Your preference could not be saved. Please try again.":null;
 const statusIsError=["unverified","consent-error","error"].includes(params.status??"");
 return <main className="min-h-screen bg-[#f7f6f1] p-5 text-stone-800"><div className="mx-auto max-w-3xl space-y-5">
  <Link href="/official/notifications" className="text-sm font-semibold text-forest-800">← Notification centre</Link>
  <header className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-700">Your official account</p><h1 className="mt-2 text-2xl font-semibold tracking-tight text-forest-950 sm:text-3xl">Notification preferences</h1><p className="mt-2 text-sm leading-6 text-stone-600">Control notification choices for your active appointment at {authorityResult.data?.name??"your traditional authority"}.</p></header>
  {status?<p role={statusIsError?"alert":"status"} className="rounded-xl border border-stone-200 bg-white p-4 text-sm">{status}</p>:null}
  {loadError?<p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Preference or consent information could not be loaded. Refresh before changing a setting.</p>:null}
  <section className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-7"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold text-forest-950">Case assignment notifications</h2><p className="mt-1 max-w-xl text-sm leading-6 text-stone-600">Assignment, reassignment and removal notices in your official case inbox.</p></div><span className="rounded-full bg-cream-100 px-3 py-1 text-xs font-semibold text-forest-800">In-app</span></div>
   <form action={saveOfficialNotificationPreference} className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-stone-100 pt-5"><input type="hidden" name="category" value="case_assignment"/><label className="flex items-center gap-3 text-sm font-medium text-stone-800"><input type="checkbox" name="enabled" defaultChecked={enabled} disabled={loadError} className="h-4 w-4 accent-emerald-800"/> Receive case-assignment notifications</label><button disabled={loadError} className="rounded-lg bg-forest-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest-800 disabled:cursor-not-allowed disabled:opacity-50">Save preference</button></form>
  </section>
  <section className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-7"><h2 className="font-semibold text-forest-950">External notification consent</h2><p className="mt-2 text-sm leading-6 text-stone-600">Consent is optional and separate for each channel. Your destination must be verified in your Makgotla sign-in account. You can withdraw consent at any time.</p>
   <div className="mt-5 space-y-4">
    {(["email","sms"] as const).map(channel=>{const verified=channel==="email"?email:sms;const current=state(channel);const granted=current?.is_granted??false;const destination=channel==="email"?user.email:user.phone;return <div key={channel} className="rounded-xl border border-stone-200 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold text-stone-900">{channel==="email"?"Email":"SMS"}</h3><p className="mt-1 text-sm text-stone-600">{mask(destination)} · {verified?"Verified":"Not verified"}</p><p className="mt-1 text-xs text-stone-500">{granted?"Consent active":"No active consent"}{current?.granted_at?" · Granted "+new Date(current.granted_at).toLocaleDateString("en-ZA"):""}</p></div><span className="rounded-full bg-stone-100 px-3 py-1 text-xs text-stone-700">{granted?"Opted in":"Opted out"}</span></div>
      <p className="mt-3 text-xs leading-5 text-stone-500">If enabled later, this channel may be used for case-assignment notices from this authority. It will not be used for marketing. Consent does not activate delivery while the messaging service is unavailable.</p>
      <div className="mt-4 flex flex-wrap gap-2">{!granted?<form action={saveOfficialChannelConsent}><input type="hidden" name="channel" value={channel}/><input type="hidden" name="granted" value="true"/><label className="mr-2 flex items-start gap-2 text-xs text-stone-600"><input type="checkbox" name="consent_acknowledged" required className="mt-0.5"/> I agree to receive case-assignment notices through this channel if delivery is enabled.</label><button disabled={!verified||loadError} className="rounded-lg bg-forest-950 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">Give {channel==="email"?"email":"SMS"} consent</button></form>:<form action={saveOfficialChannelConsent}><input type="hidden" name="channel" value={channel}/><input type="hidden" name="granted" value="false"/><button disabled={loadError} className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 disabled:opacity-40">Withdraw consent</button></form>}</div>
     </div>})}
   </div>
   <p className="mt-4 text-xs leading-5 text-stone-500">Your consent record is authority-scoped and timestamped. The current verified contact is read from Supabase Auth; Makgotla does not copy the email address or mobile number into the consent ledger.</p>
  </section>
  <p className="text-xs leading-5 text-stone-500">These settings do not change case assignment, official duties, deadlines or governance decisions. External delivery remains disabled until a provider and compliant delivery worker are configured.</p>
 </div></main>;
}
