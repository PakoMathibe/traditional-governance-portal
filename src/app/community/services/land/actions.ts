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

export async function respondToLandInformationRequest(formData:FormData){
 const supabase=await createClient();
 const {data:{user},error:userError}=await supabase.auth.getUser();
 if(userError||!user)redirect("/login");
 const requestId=value(formData,"requestId",64);
 const response=value(formData,"responseText",4000);
 if(!uuid.test(requestId)||response.length<2)fail("invalid");
 const {data:request,error:requestError}=await supabase.schema("makgotla").from("land_application_information_requests")
  .select("id,application_id,authority_id,request_status").eq("id",requestId).eq("request_status","open").maybeSingle();
 if(requestError||!request)fail("request-not-open");
 const {data:application,error:applicationError}=await supabase.schema("makgotla").from("land_applications")
  .select("id,applicant_person_id").eq("id",request.application_id).eq("authority_id",request.authority_id).maybeSingle();
 if(applicationError||!application)fail("application-not-found");
 const {data:link,error:linkError}=await supabase.schema("makgotla").from("person_account_links")
  .select("id").eq("user_id",user.id).eq("authority_id",request.authority_id)
  .eq("person_id",application.applicant_person_id).eq("link_type","self")
  .eq("verification_status","verified").maybeSingle();
 if(linkError||!link)fail("identity-not-verified");
 const {error}=await supabase.schema("makgotla").from("land_application_information_requests")
  .update({request_status:"responded",response_text:response,responded_by:user.id})
  .eq("id",requestId).eq("request_status","open");
 if(error){console.error("Land information response failed",error.code);fail("response-failed");}
 redirect("/community/services/land?status=response-submitted");
}


export async function submitLandChangeRequest(formData:FormData){
 const supabase=await createClient();
 const {data:{user},error:userError}=await supabase.auth.getUser();
 if(userError||!user)redirect("/login");
 const personId=value(formData,"personId",64);
 const allocationNumber=value(formData,"allocationNumber",40).toUpperCase();
 const proposedPersonNumber=value(formData,"proposedPersonNumber",40).toUpperCase();
 const changeType=value(formData,"changeType",32);
 const relationship=value(formData,"relationshipToCurrentHolder",160);
 const claimBasis=value(formData,"claimBasis",1000);
 const evidenceSummary=value(formData,"evidenceSummary",2000);
 const notes=value(formData,"applicantNotes",4000);
 const requestedDate=value(formData,"requestedEffectiveDate",10);
 if(!uuid.test(personId)||allocationNumber.length<3||proposedPersonNumber.length<2||
  !["transfer","succession","occupancy_change"].includes(changeType)||claimBasis.length<2||
  evidenceSummary.length<2||(requestedDate&&!/^\\d{4}-\\d{2}-\\d{2}$/.test(requestedDate)))fail("change-invalid");
 const {data:link,error:linkError}=await supabase.schema("makgotla").from("person_account_links")
  .select("authority_id,person_id").eq("user_id",user.id).eq("person_id",personId)
  .eq("link_type","self").eq("verification_status","verified").maybeSingle();
 if(linkError||!link)fail("identity-not-verified");
 const [{data:allocationRows,error:allocationError},{data:personRows,error:personError}]=await Promise.all([
  supabase.schema("makgotla").rpc("lookup_land_change_allocation",{p_authority_id:link.authority_id,p_applicant_person_id:personId,p_allocation_number:allocationNumber}),
  supabase.schema("makgotla").rpc("lookup_land_change_person",{p_authority_id:link.authority_id,p_applicant_person_id:personId,p_person_number:proposedPersonNumber})
 ]);
 const allocation=Array.isArray(allocationRows)?allocationRows[0]:allocationRows;
 const proposed=Array.isArray(personRows)?personRows[0]:personRows;
 if(allocationError||!allocation)fail("change-allocation-invalid");
 if(personError||!proposed||proposed.person_id===allocation.current_holder_person_id)fail("change-proposed-person-invalid");
 const {error}=await supabase.schema("makgotla").from("land_change_requests").insert({
  authority_id:link.authority_id,allocation_id:allocation.allocation_id,change_type:changeType,
  applicant_person_id:personId,current_holder_person_id:allocation.current_holder_person_id,
  proposed_person_id:proposed.person_id,proposed_person_number:proposed.person_number,
  relationship_to_current_holder:relationship||null,claim_basis:claimBasis,evidence_summary:evidenceSummary,
  applicant_notes:notes||null,requested_effective_date:requestedDate||null,submitted_by:user.id
 });
 if(error){console.error("Community land change submission failed",error.code);fail(error.code==="23505"?"change-duplicate":"change-submit-failed");}
 redirect("/community/services/land?status=change-submitted");
}

export async function respondToLandChangeRequest(formData:FormData){
 const supabase=await createClient();
 const {data:{user},error:userError}=await supabase.auth.getUser();
 if(userError||!user)redirect("/login");
 const requestId=value(formData,"changeRequestId",64);
 const response=value(formData,"applicantResponse",4000);
 if(!uuid.test(requestId)||response.length<2)fail("change-response-invalid");
 const {data:request,error:requestError}=await supabase.schema("makgotla").from("land_change_requests")
  .select("id,request_status").eq("id",requestId).eq("request_status","awaiting_information").maybeSingle();
 if(requestError||!request)fail("change-request-not-open");
 const {error}=await supabase.schema("makgotla").from("land_change_requests")
  .update({request_status:"information_submitted",applicant_response:response})
  .eq("id",requestId).eq("request_status","awaiting_information");
 if(error){console.error("Land change response failed",error.code);fail("change-response-failed");}
 redirect("/community/services/land?status=change-response-submitted");
}
