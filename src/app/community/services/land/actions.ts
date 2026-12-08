"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function fail(code:string):never{redirect("/community/services/land?status="+code);}
function value(data:FormData,name:string,max:number){return String(data.get(name)??"").trim().slice(0,max);}

export async function submitLandApplication(formData:FormData){
 const supabase=await createClient();
 const {data:{user},error:userError}=await supabase.auth.getUser();
 if(userError||!user)redirect("/login");
 const personId=value(formData,"personId",64);
 const householdMembershipId=value(formData,"householdMembershipId",64);
 const proposedUse=value(formData,"proposedUse",500);
 const notes=value(formData,"applicantNotes",4000);
 const evidenceDescription=value(formData,"evidenceDescription",1000);
 const evidenceReference=value(formData,"evidenceReference",500);
 if(!uuid.test(personId)||(householdMembershipId&&!uuid.test(householdMembershipId))||proposedUse.length<2)fail("invalid");
 const {data:link,error:linkError}=await supabase.schema("makgotla").from("person_account_links")
  .select("authority_id,person_id").eq("user_id",user.id).eq("person_id",personId)
  .eq("link_type","self").eq("verification_status","verified").maybeSingle();
 if(linkError||!link)fail("identity-not-verified");
 const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Johannesburg"}).format(new Date());
 const [{data:person,error:personError},{data:membership,error:membershipError}]=await Promise.all([
  supabase.schema("makgotla").from("people").select("id,person_status,date_of_birth")
   .eq("id",personId).eq("authority_id",link.authority_id).maybeSingle(),
  supabase.schema("makgotla").from("community_memberships").select("id")
   .eq("authority_id",link.authority_id).eq("person_id",personId).eq("membership_status","active")
   .or("starts_at.is.null,starts_at.lte."+today).or("ends_at.is.null,ends_at.gte."+today).maybeSingle()
 ]);
 if(personError||!person||person.person_status!=="active"||!person.date_of_birth)fail("person-not-eligible");
 const cutoff=new Date(today+"T00:00:00Z");cutoff.setUTCFullYear(cutoff.getUTCFullYear()-18);
 if(person.date_of_birth>cutoff.toISOString().slice(0,10))fail("adult-applicant-required");
 if(membershipError||!membership)fail("active-membership-required");
 let householdId:string|null=null;
 if(householdMembershipId){
  const {data:hm,error:hmError}=await supabase.schema("makgotla").from("household_memberships")
   .select("id,household_id").eq("id",householdMembershipId).eq("authority_id",link.authority_id)
   .eq("person_id",personId).eq("membership_status","active")
   .or("starts_at.is.null,starts_at.lte."+today).or("ends_at.is.null,ends_at.gte."+today).maybeSingle();
  if(hmError||!hm)fail("invalid-household-link");
  householdId=hm.household_id;
 }
 const {error}=await supabase.schema("makgotla").from("land_applications").insert({
  authority_id:link.authority_id,applicant_person_id:personId,household_id:householdId,
  application_type:"new_allocation",proposed_use:proposedUse,applicant_notes:notes||null,
  evidence_description:evidenceDescription||null,evidence_reference:evidenceReference||null,
  submitted_by:user.id
 });
 if(error){console.error("Community land application submission failed",error.code);fail("submission-failed");}
 redirect("/community/services/land?status=submitted");
}
