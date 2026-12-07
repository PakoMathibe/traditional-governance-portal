"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const value=(formData:FormData,key:string,max:number)=>String(formData.get(key)??"").trim().slice(0,max);
function communityFail(status:string):never{redirect(`/community/services/proof-of-residence?status=${status}`);}
function officialFail(status:string):never{redirect(`/official/services/proof-of-residence?status=${status}`);}

export async function submitProofOfResidence(formData:FormData){
 const supabase=await createClient();
 const {data:{user},error:userError}=await supabase.auth.getUser();
 if(userError||!user)redirect("/login");
 const authorityId=value(formData,"authorityId",64),personId=value(formData,"personId",64);
 const householdMembershipId=value(formData,"householdMembershipId",64);
 const address1=value(formData,"addressLine1",200),address2=value(formData,"addressLine2",200);
 const village=value(formData,"villageOrArea",120),postalCode=value(formData,"postalCode",12);
 const residenceSince=value(formData,"residenceSince",10),purpose=value(formData,"purpose",250);
 const notes=value(formData,"applicantNotes",2000),evidenceDescription=value(formData,"evidenceDescription",1000);
 const evidenceReference=value(formData,"evidenceReference",500);
 if(!uuidPattern.test(authorityId)||!uuidPattern.test(personId)||(householdMembershipId&&!uuidPattern.test(householdMembershipId))
  ||address1.length<2||village.length<2||purpose.length<2||formData.get("applicantDeclaration")!=="on")communityFail("invalid");
 if(residenceSince&&(!/^\d{4}-\d{2}-\d{2}$/.test(residenceSince)||residenceSince>new Date().toISOString().slice(0,10)))communityFail("invalid");

 const {data:link,error:linkError}=await supabase.schema("makgotla").from("person_account_links")
  .select("id").eq("authority_id",authorityId).eq("person_id",personId).eq("user_id",user.id)
  .eq("link_type","self").eq("verification_status","verified").maybeSingle();
 if(linkError||!link)communityFail("identity-not-verified");

 const {data:person,error:personError}=await supabase.schema("makgotla").from("people")
  .select("id,person_status,date_of_birth").eq("id",personId).eq("authority_id",authorityId).maybeSingle();
 if(personError||!person||person.person_status!=="active"||!person.date_of_birth)communityFail("person-not-eligible");
 const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Johannesburg"}).format(new Date());
 const cutoff=new Date(today+"T00:00:00Z");cutoff.setUTCFullYear(cutoff.getUTCFullYear()-18);
 if(person.date_of_birth>cutoff.toISOString().slice(0,10))communityFail("adult-applicant-required");
 const {data:membership,error:membershipError}=await supabase.schema("makgotla").from("community_memberships")
  .select("id").eq("authority_id",authorityId).eq("person_id",personId).eq("membership_status","active")
  .or(`starts_at.is.null,starts_at.lte.${today}`).or(`ends_at.is.null,ends_at.gte.${today}`).maybeSingle();
 if(membershipError||!membership)communityFail("active-membership-required");

 let householdId:string|null=null;
 if(householdMembershipId){
  const {data:householdMembership,error:householdError}=await supabase.schema("makgotla").from("household_memberships")
   .select("id,household_id").eq("id",householdMembershipId).eq("authority_id",authorityId)
   .eq("person_id",personId).eq("membership_status","active")
   .or(`starts_at.is.null,starts_at.lte.${today}`).or(`ends_at.is.null,ends_at.gte.${today}`).maybeSingle();
  if(householdError||!householdMembership)communityFail("invalid-household-link");
  householdId=householdMembership.household_id;
 }

 const {error}=await supabase.schema("makgotla").from("proof_of_residence_applications").insert({
  authority_id:authorityId,applicant_person_id:personId,household_id:householdId,
  household_membership_id:householdMembershipId||null,
  residence_address_line_1:address1,residence_address_line_2:address2||null,
  village_or_area:village,postal_code:postalCode||null,residence_since:residenceSince||null,
  purpose,applicant_notes:notes||null,supporting_evidence_description:evidenceDescription||null,
  supporting_evidence_reference:evidenceReference||null,applicant_declaration:true,submitted_by:user.id
 });
 if(error){console.error("Proof of residence submission failed",error.code);communityFail("submission-failed");}
 redirect("/community/services/proof-of-residence?status=submitted");
}

async function requireAuthorityAdmin(){
 const access=await verifyOfficialAccess();
 if(access.status==="unauthenticated")redirect("/official-access");
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official?error=unauthorised");
 return access;
}
async function updateApplication(id:string,updates:Record<string,unknown>,allowedStatuses:string[]){
 const access=await requireAuthorityAdmin();
 if(!uuidPattern.test(id))officialFail("invalid");
 const supabase=await createClient();
 const {data,error}=await supabase.schema("makgotla").from("proof_of_residence_applications")
  .update(updates).eq("id",id).eq("authority_id",access.membership.authority_id)
  .in("status",allowedStatuses).select("id").maybeSingle();
 if(error||!data){console.error("Proof of residence review update failed",error?.code);officialFail("transition-failed");}
 redirect("/official/services/proof-of-residence?status=updated");
}

export async function startProofOfResidenceReview(formData:FormData){
 const id=value(formData,"applicationId",64),note=value(formData,"reviewNotes",4000);
 await updateApplication(id,{status:"under_review",review_notes:note||null},["submitted"]);
}
export async function saveProofOfResidenceReviewNotes(formData:FormData){
 const id=value(formData,"applicationId",64),note=value(formData,"reviewNotes",4000);
 await updateApplication(id,{review_notes:note||null},["under_review"]);
}
export async function approveProofOfResidence(formData:FormData){
 const id=value(formData,"applicationId",64),note=value(formData,"reviewNotes",4000);
 await updateApplication(id,{status:"approved",review_notes:note||null},["submitted","under_review"]);
}
export async function rejectProofOfResidence(formData:FormData){
 const id=value(formData,"applicationId",64),reason=value(formData,"rejectionReason",2000);
 if(reason.length<2)officialFail("rejection-reason-required");
 await updateApplication(id,{status:"rejected",rejection_reason:reason},["submitted","under_review"]);
}
export async function issueProofOfResidenceCertificate(formData:FormData){
 const id=value(formData,"applicationId",64);
 await updateApplication(id,{status:"issued"},["approved"]);
}
