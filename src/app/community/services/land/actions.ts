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


const allowedMime = new Set(["application/pdf","image/jpeg","image/png"]);
const allowedCategories = new Set(["identity_support","residence","site_plan","consent","proof_of_payment","supporting_evidence","other"]);

export async function uploadLandApplicationDocument(formData:FormData){
 const supabase=await createClient();
 const {data:{user},error:userError}=await supabase.auth.getUser();
 if(userError||!user)redirect("/login");
 const applicationId=value(formData,"applicationId",64);
 const requestId=value(formData,"requestId",64);
 const category=value(formData,"documentCategory",40);
 const entry=formData.get("document");
 if(!uuid.test(applicationId)||(requestId&&!uuid.test(requestId))||!allowedCategories.has(category))fail("invalid");
 if(!(entry instanceof File)||entry.size<1||entry.size>10*1024*1024||!allowedMime.has(entry.type))fail("invalid-document");
 const signature=new Uint8Array(await entry.slice(0,8).arrayBuffer());
 const validSignature=entry.type==="application/pdf"
  ? signature[0]===0x25&&signature[1]===0x50&&signature[2]===0x44&&signature[3]===0x46&&signature[4]===0x2d
  : entry.type==="image/png"
   ? signature[0]===0x89&&signature[1]===0x50&&signature[2]===0x4e&&signature[3]===0x47&&signature[4]===0x0d&&signature[5]===0x0a&&signature[6]===0x1a&&signature[7]===0x0a
   : signature[0]===0xff&&signature[1]===0xd8&&signature[2]===0xff;
 if(!validSignature)fail("invalid-document");
 const {data:application,error:applicationError}=await supabase.schema("makgotla").from("land_applications")
  .select("id,authority_id,applicant_person_id").eq("id",applicationId).maybeSingle();
 if(applicationError||!application)fail("application-not-found");
 const {data:link,error:linkError}=await supabase.schema("makgotla").from("person_account_links")
  .select("id").eq("user_id",user.id).eq("authority_id",application.authority_id)
  .eq("person_id",application.applicant_person_id).eq("link_type","self")
  .eq("verification_status","verified").maybeSingle();
 if(linkError||!link)fail("identity-not-verified");
 if(requestId){
  const {data:request,error}=await supabase.schema("makgotla").from("land_application_information_requests")
   .select("id").eq("id",requestId).eq("application_id",applicationId).eq("authority_id",application.authority_id).eq("request_status","open").maybeSingle();
  if(error||!request)fail("request-not-open");
 }
 const extension=entry.type==="application/pdf"?"pdf":entry.type==="image/jpeg"?"jpg":"png";
 const documentId=crypto.randomUUID();
 const path=application.authority_id+"/"+application.id+"/"+documentId+"."+extension;
 const {data:metadata,error:metadataError}=await supabase.schema("makgotla").from("land_application_documents").insert({
  authority_id:application.authority_id,application_id:application.id,
  information_request_id:requestId||null,document_category:category,
  original_file_name:entry.name.slice(0,255),storage_path:path,mime_type:entry.type,
  size_bytes:entry.size,uploaded_by:user.id
 }).select("id").single();
 if(metadataError||!metadata) {console.error("Land document metadata insert failed",metadataError?.code);fail("document-save-failed");}
 const {error:uploadError}=await supabase.storage.from("makgotla-land-evidence").upload(path,entry,{contentType:entry.type,upsert:false});
 if(uploadError){
  await supabase.schema("makgotla").from("land_application_documents").update({upload_status:"upload_failed"}).eq("id",metadata.id);
  console.error("Land evidence upload failed",uploadError.message);
  fail("document-upload-failed");
 }
 const {error:completeError}=await supabase.schema("makgotla").from("land_application_documents")
  .update({upload_status:"available"}).eq("id",metadata.id).eq("uploaded_by",user.id);
 if(completeError){console.error("Land evidence completion update failed",completeError.code);fail("document-processing-failed");}
 redirect("/community/services/land?status=document-uploaded");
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
