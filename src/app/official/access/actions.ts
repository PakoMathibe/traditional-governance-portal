"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const fail=(status:string):never=>redirect("/official/access?status="+status);
function validDate(value:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;const d=new Date(value+"T00:00:00Z");return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===value;}
function dateStart(value:string){return value?new Date(value+"T00:00:00+02:00").toISOString():new Date().toISOString();}
function dateEnd(value:string){return value?new Date(value+"T23:59:59+02:00").toISOString():null;}
async function requireAuthorityAdmin(){
 const access=await verifyOfficialAccess();
 if(access.status==="unauthenticated")redirect("/official-access");
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official?error=unauthorised");
 return access;
}
async function validateUnit(supabase:Awaited<ReturnType<typeof createClient>>,authorityId:string,roleCode:string,unitId:string){
 if(roleCode==="authority_admin"){if(unitId)fail("invalid-scope");return null;}
 if(roleCode!=="governance_official"||!uuid.test(unitId))fail("invalid-scope");
 const {data,error}=await supabase.schema("makgotla").from("governance_units").select("id,status").eq("id",unitId).eq("authority_id",authorityId).maybeSingle();
 if(error)fail("unavailable");if(!data||data.status!=="active")fail("invalid-scope");
 return unitId;
}

export async function createOfficialMembership(formData:FormData){
 const access=await requireAuthorityAdmin(),username=String(formData.get("username")??"").trim().toLowerCase();
 const roleCode=String(formData.get("roleCode")??""),unitId=String(formData.get("unitId")??"");
 const roleTitle=String(formData.get("roleTitle")??"").trim(),starts=String(formData.get("startsAt")??""),ends=String(formData.get("endsAt")??"");
 if(!/^[a-z0-9][a-z0-9._-]{2,63}$/.test(username)||!["authority_admin","governance_official"].includes(roleCode)||roleTitle.length>120||(starts&&!validDate(starts))||(ends&&!validDate(ends))||(starts&&ends&&ends<starts))fail("invalid-membership");
 const supabase=await createClient(),scopedUnit=await validateUnit(supabase,access.membership.authority_id,roleCode,unitId);
 const admin=createAdminClient();
 const {data:profile,error:profileError}=await admin.schema("makgotla").from("user_profiles").select("user_id,username").eq("username",username).maybeSingle();
 if(profileError)fail("unavailable");if(!profile)fail("account-not-eligible");
 const {data:userResult,error:userError}=await admin.auth.admin.getUserById(profile!.user_id);
 if(userError||!userResult.user||!userResult.user.email_confirmed_at)fail("account-not-eligible");
 const {data:existing,error:existingError}=await supabase.schema("makgotla").from("authority_memberships").select("id").eq("authority_id",access.membership.authority_id).eq("user_id",profile!.user_id).in("membership_status",["active","pending"]).limit(1);
 if(existingError)fail("unavailable");if(existing&&existing.length)fail("membership-exists");
 const {error}=await supabase.schema("makgotla").from("authority_memberships").insert({
  authority_id:access.membership.authority_id,user_id:profile!.user_id,governance_unit_id:scopedUnit,
  role_code:roleCode,role_title:roleTitle||null,membership_status:"active",
  starts_at:dateStart(starts),ends_at:dateEnd(ends)
 });
 if(error){console.error("Official membership create failed",error.code);fail(error.code==="23505"?"membership-exists":"unavailable");}
 redirect("/official/access?status=membership-created");
}

export async function updateOfficialMembership(formData:FormData){
 const access=await requireAuthorityAdmin(),id=String(formData.get("membershipId")??"");
 const expectedStatus=String(formData.get("expectedStatus")??""),expectedRole=String(formData.get("expectedRoleCode")??"");
 const roleCode=String(formData.get("roleCode")??""),unitId=String(formData.get("unitId")??"");
 const roleTitle=String(formData.get("roleTitle")??"").trim(),status=String(formData.get("membershipStatus")??"");
 const starts=String(formData.get("startsAt")??""),ends=String(formData.get("endsAt")??"");
 if(!uuid.test(id)||!["active","pending","suspended","revoked"].includes(expectedStatus)||!["authority_admin","governance_official"].includes(expectedRole)||!["authority_admin","governance_official"].includes(roleCode)||!["active","pending","suspended","revoked"].includes(status)||roleTitle.length>120||(starts&&!validDate(starts))||(ends&&!validDate(ends))||(starts&&ends&&ends<starts))fail("invalid-membership");
 const supabase=await createClient(),scopedUnit=await validateUnit(supabase,access.membership.authority_id,roleCode,unitId);
 const {data:current,error:lookupError}=await supabase.schema("makgotla").from("authority_memberships").select("id,user_id,role_code,membership_status").eq("id",id).eq("authority_id",access.membership.authority_id).maybeSingle();
 if(lookupError)fail("unavailable");if(!current)fail("not-found");
 const now=new Date(),nextStart=dateStart(starts),nextEnd=dateEnd(ends),nextStartDate=new Date(nextStart),nextEndDate=nextEnd?new Date(nextEnd):null;
 const losesEffectiveAdmin=status!=="active"||roleCode!=="authority_admin"||nextStartDate>now||(nextEndDate!==null&&nextEndDate<=now);
 if(current!.user_id===access.user.id&&current!.role_code==="authority_admin"&&current!.membership_status==="active"&&losesEffectiveAdmin)fail("self-lockout");
 const requiresAdminCoverage=losesEffectiveAdmin||(nextEndDate!==null&&nextEndDate>now);
 if(current!.membership_status==="active"&&current!.role_code==="authority_admin"&&requiresAdminCoverage){
  const coverageUntil=new Date(Math.max(now.getTime(),nextStartDate.getTime(),nextEndDate?.getTime()??0)).toISOString();
  const nowIso=now.toISOString();
  const {count,error}=await supabase.schema("makgotla").from("authority_memberships").select("id",{count:"exact",head:true}).eq("authority_id",access.membership.authority_id).eq("role_code","authority_admin").eq("membership_status","active").neq("id",id).or("starts_at.is.null,starts_at.lte."+nowIso).or("ends_at.is.null,ends_at.gt."+coverageUntil);
  if(error)fail("unavailable");if((count??0)===0)fail("last-authority-admin");
 }
 const {data:updated,error}=await supabase.schema("makgotla").from("authority_memberships").update({
  role_code:roleCode,role_title:roleTitle||null,governance_unit_id:scopedUnit,membership_status:status,
  starts_at:nextStart,ends_at:nextEnd,updated_at:new Date().toISOString()
 }).eq("id",id).eq("authority_id",access.membership.authority_id).eq("membership_status",expectedStatus).eq("role_code",expectedRole).select("id").maybeSingle();
 if(error)fail("unavailable");if(!updated)fail("stale-membership");
 redirect("/official/access?status=membership-updated");
}
