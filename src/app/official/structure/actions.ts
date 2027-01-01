"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const fail=(status:string):never=>redirect("/official/structure?status="+status);
async function requireAuthorityAdmin(){
 const access=await verifyOfficialAccess();
 if(access.status==="unauthenticated")redirect("/official-access");
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official?error=unauthorised");
 return access;
}

export async function createGovernanceUnitType(formData:FormData){
 const access=await requireAuthorityAdmin();
 const code=String(formData.get("code")??"").trim().toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"");
 const label=String(formData.get("label")??"").trim(),plural=String(formData.get("pluralLabel")??"").trim(),description=String(formData.get("description")??"").trim();
 const sortOrder=Number(formData.get("sortOrder")??0),allowsChildren=formData.get("allowsChildren")==="on";
 if(!/^[a-z][a-z0-9_]{1,63}$/.test(code)||label.length<2||label.length>120||(plural&&(plural.length<2||plural.length>120))||description.length>2000||!Number.isInteger(sortOrder)||sortOrder<0||sortOrder>10000)fail("invalid-type");
 const supabase=await createClient();
 const {error}=await supabase.schema("makgotla").from("governance_unit_types").insert({
  authority_id:access.membership.authority_id,code,label,plural_label:plural||null,description:description||null,
  allows_children:allowsChildren,sort_order:sortOrder,translations:{},is_active:true
 });
 if(error){console.error("Governance unit type create failed",error.code);fail(error.code==="23505"?"duplicate-type":"unavailable");}
 redirect("/official/structure?status=type-created");
}

export async function updateGovernanceUnitType(formData:FormData){
 const access=await requireAuthorityAdmin(),id=String(formData.get("typeId")??""),active=String(formData.get("isActive")??"");
 const label=String(formData.get("label")??"").trim(),plural=String(formData.get("pluralLabel")??"").trim(),description=String(formData.get("description")??"").trim();
 const allowsChildren=formData.get("allowsChildren")==="on",sortOrder=Number(formData.get("sortOrder")??0);
 if(!uuid.test(id)||!["true","false"].includes(active)||label.length<2||label.length>120||(plural&&(plural.length<2||plural.length>120))||description.length>2000||!Number.isInteger(sortOrder)||sortOrder<0||sortOrder>10000)fail("invalid-type");
 const supabase=await createClient();
 const {data:existingType,error:lookupError}=await supabase.schema("makgotla").from("governance_unit_types").select("code").eq("id",id).eq("authority_id",access.membership.authority_id).maybeSingle();
 if(lookupError)fail("unavailable");if(!existingType)fail("not-found");
 if(!allowsChildren){
  const {data:parentUnits,error:parentUnitsError}=await supabase.schema("makgotla").from("governance_units").select("id").eq("authority_id",access.membership.authority_id).eq("unit_type",existingType!.code).eq("status","active");
  if(parentUnitsError)fail("unavailable");
  const parentIds=(parentUnits??[]).map((unit:{id:string})=>unit.id);
  if(parentIds.length){const {count,error}=await supabase.schema("makgotla").from("governance_units").select("id",{count:"exact",head:true}).eq("authority_id",access.membership.authority_id).in("parent_unit_id",parentIds).eq("status","active");if(error)fail("unavailable");if((count??0)>0)fail("type-has-active-children");}
 }
 const {data:updated,error}=await supabase.schema("makgotla").from("governance_unit_types").update({
  label,plural_label:plural||null,description:description||null,allows_children:allowsChildren,
  sort_order:sortOrder,is_active:active==="true",updated_at:new Date().toISOString()
 }).eq("id",id).eq("authority_id",access.membership.authority_id).select("id").maybeSingle();
 if(error)fail("unavailable");if(!updated)fail("stale-type");
 redirect("/official/structure?status=type-updated");
}

export async function createGovernanceUnit(formData:FormData){
 const access=await requireAuthorityAdmin();
 const name=String(formData.get("name")??"").trim(),unitType=String(formData.get("unitType")??"");
 const parentId=String(formData.get("parentUnitId")??""),code=String(formData.get("code")??"").trim().toUpperCase(),description=String(formData.get("description")??"").trim();
 if(name.length<2||name.length>160||! /^[a-z][a-z0-9_]{1,63}$/.test(unitType)||(parentId&&!uuid.test(parentId))||(code&&!/^[A-Z0-9][A-Z0-9._/-]{0,39}$/.test(code))||description.length>2000)fail("invalid-unit");
 const supabase=await createClient();
 const {data:type,error:typeError}=await supabase.schema("makgotla").from("governance_unit_types").select("code,is_active").eq("authority_id",access.membership.authority_id).eq("code",unitType).maybeSingle();
 if(typeError)fail("unavailable");if(!type||!type.is_active)fail("invalid-unit-type");
 if(parentId){
  const {data:parent,error:parentError}=await supabase.schema("makgotla").from("governance_units").select("id,unit_type,status").eq("id",parentId).eq("authority_id",access.membership.authority_id).maybeSingle();
  if(parentError)fail("unavailable");if(!parent||parent.status!=="active")fail("invalid-parent");
  const {data:parentType,error:parentTypeError}=await supabase.schema("makgotla").from("governance_unit_types").select("allows_children,is_active").eq("authority_id",access.membership.authority_id).eq("code",parent!.unit_type).maybeSingle();
  if(parentTypeError)fail("unavailable");if(!parentType||!parentType.is_active||!parentType.allows_children)fail("parent-cannot-have-children");
 }
 const {error}=await supabase.schema("makgotla").from("governance_units").insert({
  authority_id:access.membership.authority_id,parent_unit_id:parentId||null,unit_type:unitType,name,code:code||null,
  description:description||null,metadata:{},status:"active"
 });
 if(error){console.error("Governance unit create failed",error.code);fail(error.code==="23505"?"duplicate-unit":"unavailable");}
 redirect("/official/structure?status=unit-created");
}

export async function updateGovernanceUnit(formData:FormData){
 const access=await requireAuthorityAdmin(),id=String(formData.get("unitId")??""),expectedStatus=String(formData.get("expectedStatus")??"");
 const name=String(formData.get("name")??"").trim(),description=String(formData.get("description")??"").trim(),status=String(formData.get("status")??"");
 if(!uuid.test(id)||!["active","inactive","archived"].includes(expectedStatus)||!["active","inactive","archived"].includes(status)||name.length<2||name.length>160||description.length>2000)fail("invalid-unit");
 const supabase=await createClient();
 const {data:current,error:currentError}=await supabase.schema("makgotla").from("governance_units").select("parent_unit_id").eq("id",id).eq("authority_id",access.membership.authority_id).maybeSingle();
 if(currentError)fail("unavailable");if(!current)fail("not-found");
 if(status==="active"&&current!.parent_unit_id){
  const {data:parent,error:parentError}=await supabase.schema("makgotla").from("governance_units").select("unit_type,status").eq("id",current!.parent_unit_id).eq("authority_id",access.membership.authority_id).maybeSingle();
  if(parentError)fail("unavailable");if(!parent||parent.status!=="active")fail("invalid-parent");
  const {data:parentType,error:parentTypeError}=await supabase.schema("makgotla").from("governance_unit_types").select("allows_children,is_active").eq("authority_id",access.membership.authority_id).eq("code",parent!.unit_type).maybeSingle();
  if(parentTypeError)fail("unavailable");if(!parentType||!parentType.is_active||!parentType.allows_children)fail("parent-cannot-have-children");
 }
 if(status!=="active"){
  const [{count:children, error:childrenError},{count:officials,error:officialsError}]=await Promise.all([
   supabase.schema("makgotla").from("governance_units").select("id",{count:"exact",head:true}).eq("authority_id",access.membership.authority_id).eq("parent_unit_id",id).eq("status","active"),
   supabase.schema("makgotla").from("authority_memberships").select("id",{count:"exact",head:true}).eq("authority_id",access.membership.authority_id).eq("governance_unit_id",id).eq("membership_status","active")
  ]);
  if(childrenError||officialsError)fail("unavailable");
  if((children??0)>0)fail("unit-has-active-children");
  if((officials??0)>0)fail("unit-has-active-officials");
 }
 const {data:updated,error}=await supabase.schema("makgotla").from("governance_units").update({
  name,description:description||null,status,updated_at:new Date().toISOString()
 }).eq("id",id).eq("authority_id",access.membership.authority_id).eq("status",expectedStatus).select("id").maybeSingle();
 if(error)fail("unavailable");if(!updated)fail("stale-unit");
 redirect("/official/structure?status=unit-updated");
}
