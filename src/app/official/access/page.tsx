import Link from "next/link";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { createOfficialMembership, updateOfficialMembership } from "./actions";

type Membership={id:string;user_id:string;governance_unit_id:string|null;role_code:string;role_title:string|null;membership_status:string;starts_at:string|null;ends_at:string|null;created_at:string};
type Profile={user_id:string;username:string|null;full_name:string;phone:string|null};
type Unit={id:string;name:string;unit_type:string;status:string};
const field="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-800";
const label="mb-1.5 block text-sm font-medium text-stone-700";
const button="rounded-xl bg-forest-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest-800";
const messages:Record<string,string>={
 "membership-created":"Official access was created for the existing verified account.",
 "membership-updated":"Official access details updated.",
 "invalid-membership":"Check the username, role, title and access dates.",
 "invalid-scope":"Authority administrators must have whole-authority scope; governance officials must be assigned to an active unit.",
 "account-not-found":"No existing account was found for that username.",
 "email-unverified":"The account must verify its email before official access can be granted.",
 "membership-exists":"This account already has an active or pending membership in this authority.",
 "self-lockout":"You cannot suspend, revoke or downgrade your own active authority administrator access.",
 "last-authority-admin":"At least one other active authority administrator must remain before this administrator can be downgraded or suspended.",
 "stale-membership":"Another administrator changed this membership. Refresh before making another change.",
 "not-found":"Membership not found in this authority.",
 "unavailable":"The request could not be completed. Refresh and try again."
};
function dateInput(value:string|null){return value?new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Johannesburg",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(value)):"";}
export default async function OfficialAccessPage({searchParams}:{searchParams:Promise<{status?:string}>}){
 const access=await verifyOfficialAccess();
 if(access.status==="unauthenticated")redirect("/official-access");
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official?error=unauthorised");
 const supabase=await createClient(),admin=createAdminClient(),authorityId=access.membership.authority_id;
 const [membersResult,unitsResult]=await Promise.all([
  supabase.schema("makgotla").from("authority_memberships").select("id,user_id,governance_unit_id,role_code,role_title,membership_status,starts_at,ends_at,created_at").eq("authority_id",authorityId).order("created_at",{ascending:false}).limit(500),
  supabase.schema("makgotla").from("governance_units").select("id,name,unit_type,status").eq("authority_id",authorityId).order("name").limit(1000)
 ]);
 const memberships=(membersResult.data??[]) as Membership[],units=(unitsResult.data??[]) as Unit[];
 const userIds=[...new Set(memberships.map(m=>m.user_id))];
 const {data:profileData,error:profileError}=userIds.length?await admin.schema("makgotla").from("user_profiles").select("user_id,username,full_name,phone").in("user_id",userIds):{data:[] as Profile[],error:null};
 const profiles=(profileData??[]) as Profile[],profileMap=new Map(profiles.map(p=>[p.user_id,p])),unitMap=new Map(units.map(u=>[u.id,u]));
 const params=await searchParams,message=params.status?messages[params.status]:undefined;
 const active=memberships.filter(m=>m.membership_status==="active").length;
 const unitName=(id:string|null)=>id?(unitMap.get(id)?.name??"Unit unavailable"):"Whole authority";
 const roleName=(role:string)=>role==="authority_admin"?"Authority administrator":role==="governance_official"?"Governance official":role.replaceAll("_"," ");
 return <main className="min-h-screen bg-[#f7f6f1]">
  <header className="border-b border-stone-200 bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8"><div><Link href="/official" className="text-sm font-semibold text-forest-800 hover:underline">← Official workspace</Link><p className="mt-2 text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">Core platform administration</p><h1 className="mt-1 text-2xl font-semibold tracking-tight text-forest-950">Official access</h1><p className="mt-1 text-sm text-stone-500">Manage existing accounts authorised to work for this traditional authority.</p></div><span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">Authority scoped</span></div></header>
  <div className="mx-auto max-w-7xl space-y-8 px-5 py-8 sm:px-8">
   {message?<p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{message}</p>:null}
   {membersResult.error||unitsResult.error||profileError?<p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">Official access records could not be fully loaded. Refresh to try again.</p>:null}
   <section className="grid gap-4 sm:grid-cols-3"><div className="rounded-2xl border border-stone-200 bg-white p-5"><p className="text-xs uppercase tracking-wider text-stone-500">Official memberships</p><p className="mt-2 text-3xl font-semibold text-forest-950">{memberships.length}</p></div><div className="rounded-2xl border border-stone-200 bg-white p-5"><p className="text-xs uppercase tracking-wider text-stone-500">Active memberships</p><p className="mt-2 text-3xl font-semibold text-forest-950">{active}</p></div><div className="rounded-2xl border border-stone-200 bg-white p-5"><p className="text-xs uppercase tracking-wider text-stone-500">Active governance units</p><p className="mt-2 text-3xl font-semibold text-forest-950">{units.filter(u=>u.status==="active").length}</p></div></section>
   <section className="rounded-2xl border border-stone-200 bg-white p-6"><div className="mb-5"><h2 className="text-lg font-semibold text-forest-950">Grant access to an existing account</h2><p className="mt-1 text-sm text-stone-500">Use the account username. The account must already exist and have a verified email address; this screen does not create accounts or send invitations.</p></div><form action={createOfficialMembership} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
    <div><label className={label} htmlFor="new-username">Account username</label><input id="new-username" name="username" required minLength={3} maxLength={64} autoComplete="off" className={field}/></div>
    <div><label className={label} htmlFor="new-role">Official role</label><select id="new-role" name="roleCode" required className={field}><option value="governance_official">Governance official</option><option value="authority_admin">Authority administrator</option></select></div>
    <div><label className={label} htmlFor="new-unit">Governance unit (officials only)</label><select id="new-unit" name="unitId" className={field}><option value="">Whole authority / not applicable</option>{units.filter(u=>u.status==="active").map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select></div>
    <div><label className={label} htmlFor="new-title">Role title (optional)</label><input id="new-title" name="roleTitle" maxLength={120} placeholder="e.g. Council secretary" className={field}/></div>
    <div><label className={label} htmlFor="new-start">Access starts (South African date)</label><input id="new-start" name="startsAt" type="date" className={field}/></div>
    <div><label className={label} htmlFor="new-end">Access ends (optional)</label><input id="new-end" name="endsAt" type="date" className={field}/></div>
    <div className="sm:col-span-2 xl:col-span-3"><button className={button}>Grant official access</button></div>
   </form></section>
   <section className="rounded-2xl border border-stone-200 bg-white p-6"><div className="mb-5"><h2 className="text-lg font-semibold text-forest-950">Authority access register</h2><p className="mt-1 text-sm text-stone-500">Only memberships for this authority are listed. Access is separate from a person&apos;s traditional office appointment.</p></div>
    {memberships.length===0?<p className="rounded-xl bg-stone-50 p-5 text-sm text-stone-600">No official memberships are recorded for this authority.</p>:<div className="space-y-4">{memberships.map(m=>{
     const profile=profileMap.get(m.user_id);
     return <article key={m.id} className="rounded-xl border border-stone-200 p-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start"><div><h3 className="font-semibold text-forest-950">{profile?.full_name??"Account profile unavailable"}</h3><p className="mt-1 text-sm text-stone-500">{profile?.username?"@"+profile.username:"Username unavailable"}{profile?.phone?" · "+profile.phone:""}</p><p className="mt-1 text-xs text-stone-500">{roleName(m.role_code)} · {unitName(m.governance_unit_id)} · {m.membership_status}</p></div><span className={"w-fit rounded-full px-2.5 py-1 text-xs "+(m.membership_status==="active"?"bg-emerald-50 text-emerald-800":"bg-stone-100 text-stone-600")}>{m.membership_status}</span></div>
      {["authority_admin","governance_official"].includes(m.role_code) ? <form action={updateOfficialMembership} className="mt-4 grid gap-3 border-t border-stone-100 pt-4 sm:grid-cols-2 xl:grid-cols-3">
       <input type="hidden" name="membershipId" value={m.id}/><input type="hidden" name="expectedStatus" value={m.membership_status}/><input type="hidden" name="expectedRoleCode" value={m.role_code}/>
       <div><label className={label} htmlFor={"role-"+m.id}>Role</label><select id={"role-"+m.id} name="roleCode" defaultValue={m.role_code} className={field}><option value="authority_admin">Authority administrator</option><option value="governance_official">Governance official</option></select></div>
       <div><label className={label} htmlFor={"unit-"+m.id}>Governance unit</label><select id={"unit-"+m.id} name="unitId" defaultValue={m.governance_unit_id??""} className={field}><option value="">Whole authority / not applicable</option>{units.filter(u=>u.status==="active").map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select></div>
       <div><label className={label} htmlFor={"status-"+m.id}>Membership status</label><select id={"status-"+m.id} name="membershipStatus" defaultValue={m.membership_status} className={field}><option value="active">Active</option><option value="pending">Pending</option><option value="suspended">Suspended</option><option value="revoked">Revoked</option></select></div>
       <div><label className={label} htmlFor={"title-"+m.id}>Role title</label><input id={"title-"+m.id} name="roleTitle" maxLength={120} defaultValue={m.role_title??""} className={field}/></div>
       <div><label className={label} htmlFor={"start-"+m.id}>Access starts</label><input id={"start-"+m.id} name="startsAt" type="date" defaultValue={dateInput(m.starts_at)} className={field}/></div>
       <div><label className={label} htmlFor={"end-"+m.id}>Access ends</label><input id={"end-"+m.id} name="endsAt" type="date" defaultValue={dateInput(m.ends_at)} className={field}/></div>
       <div className="sm:col-span-2 xl:col-span-3"><button className="rounded-xl border border-stone-300 px-4 py-2.5 text-sm font-semibold text-forest-900 hover:bg-stone-50">Save access changes</button></div>
      </form> : <p className="mt-4 border-t border-stone-100 pt-4 text-sm text-amber-800">This legacy role is not recognised by the current official sign-in policy. It is shown for audit visibility and cannot be edited here.</p>}
     </article>;
    })}</div>}
   </section>
   <p className="text-xs leading-6 text-stone-500">This release manages the two currently supported official access roles. It does not yet create custom permission sets or assign platform administrator permissions. Account invitations, email delivery and self-service role requests are not enabled here.</p>
  </div>
 </main>;
}
