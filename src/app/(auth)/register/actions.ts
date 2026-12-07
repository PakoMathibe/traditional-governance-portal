"use server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
function fail(code: string): never { redirect(`/register?error=${code}`); }
export async function registerCommunityMember(formData: FormData) {
 const firstName=String(formData.get("legalFirstName")??"").trim();
 const middleNames=String(formData.get("legalMiddleNames")??"").trim();
 const surname=String(formData.get("legalSurname")??"").trim();
 const preferredName=String(formData.get("preferredName")??"").trim();
 const username=String(formData.get("username")??"").trim().toLowerCase();
 const email=String(formData.get("email")??"").trim().toLowerCase();
 const phone=String(formData.get("phone")??"").trim();
 const authorityId=String(formData.get("authorityId")??"").trim();
 const dateOfBirth=String(formData.get("dateOfBirth")??"").trim();
 const password=String(formData.get("password")??"");
 const confirmPassword=String(formData.get("confirmPassword")??"");
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
 if(firstName.length<1||firstName.length>100||middleNames.length>200||surname.length<1||surname.length>100||preferredName.length>100||!/^[a-z0-9][a-z0-9._-]{2,29}$/.test(username)||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||!/^[+0-9\s().-]{7,25}$/.test(phone)||!uuid.test(authorityId)||!dateOfBirth||password.length<12||password.length>128||password!==confirmPassword) fail("invalid");
 if(dateOfBirth){const cutoff=new Date();cutoff.setUTCFullYear(cutoff.getUTCFullYear()-18);const d=new Date(`${dateOfBirth}T00:00:00.000Z`);if(!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)||Number.isNaN(d.getTime())||d.toISOString().slice(0,10)!==dateOfBirth||dateOfBirth>cutoff.toISOString().slice(0,10))fail("invalid");}
 const admin=createAdminClient();
 const {data:authority,error:authorityError}=await admin.schema("makgotla").from("traditional_authorities").select("id").eq("id",authorityId).eq("status","active").maybeSingle();
 if(authorityError||!authority) fail("invalid");
 const origin=(await headers()).get("origin");
 const supabase=await createClient();
 const {data,error}=await supabase.auth.signUp({email,password,options:origin?{emailRedirectTo:`${origin}/auth/callback?next=/login`}:undefined});
 if(error||!data.user){console.error("Community signup could not be completed.");fail("registration");}
 if(data.user.identities?.length===0)redirect("/register?status=check-email");
 const {error:provisionError}=await admin.schema("makgotla").rpc("submit_community_registration",{p_user_id:data.user.id,p_authority_id:authorityId,p_username:username,p_phone:phone,p_legal_first_name:firstName,p_legal_middle_names:middleNames||null,p_legal_surname:surname,p_preferred_name:preferredName||null,p_date_of_birth:dateOfBirth||null});
 if(provisionError){console.error("Community registration provisioning failed.");fail("registration");}
 redirect("/register?status=check-email");
}