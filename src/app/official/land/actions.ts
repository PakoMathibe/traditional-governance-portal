"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function fail(code: string): never { redirect(`/official/land?status=${code}`); }
function field(data: FormData, name: string, max: number): string {
  return String(data.get(name) ?? "").trim().slice(0, max);
}
async function requireAdmin() {
  const access = await verifyOfficialAccess();
  if (access.status === "unauthenticated") redirect("/official-access");
  if (access.status !== "authorised" || access.membership.role_code !== "authority_admin") {
    redirect("/official?error=unauthorised");
  }
  return access;
}
function dateValue(value: string): boolean {
  return !value || /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export async function createLandParcel(formData: FormData) {
  const access = await requireAdmin();
  const parcelReference = field(formData, "parcelReference", 64);
  const parcelName = field(formData, "parcelName", 160);
  const landType = field(formData, "landType", 40);
  const village = field(formData, "villageOrArea", 120);
  const description = field(formData, "description", 4000);
  const location = field(formData, "locationDescription", 500);
  const areaRaw = field(formData, "areaSquareMetres", 32);
  const latitudeRaw = field(formData, "latitude", 32);
  const longitudeRaw = field(formData, "longitude", 32);
  const area = areaRaw ? Number(areaRaw) : null;
  const latitude = latitudeRaw ? Number(latitudeRaw) : null;
  const longitude = longitudeRaw ? Number(longitudeRaw) : null;
  if (parcelReference.length < 1 || village.length < 2 ||
      !["residential","agricultural","grazing","business","community","institutional","other"].includes(landType) ||
      (area !== null && (!Number.isFinite(area) || area <= 0)) ||
      (latitude !== null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) ||
      (longitude !== null && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180)) ||
      ((latitude === null) !== (longitude === null))) fail("invalid");
  const supabase = await createClient();
  const { error } = await supabase.schema("makgotla").from("land_parcels").insert({
    authority_id: access.membership.authority_id,
    parcel_reference: parcelReference,
    parcel_name: parcelName || null,
    land_type: landType,
    village_or_area: village,
    description: description || null,
    location_description: location || null,
    area_square_metres: area,
    latitude,
    longitude,
    created_by: access.user.id,
  });
  if (error) {
    console.error("Land parcel creation failed", error.code);
    fail(error.code === "23505" ? "duplicate-parcel-reference" : "unavailable");
  }
  redirect("/official/land?status=parcel-created");
}

export async function createLandApplication(formData: FormData) {
  const access = await requireAdmin();
  const personId = field(formData, "personId", 64);
  const householdId = field(formData, "householdId", 64);
  const parcelId = field(formData, "parcelId", 64);
  const applicationType = field(formData, "applicationType", 40);
  const proposedUse = field(formData, "proposedUse", 500);
  const notes = field(formData, "applicantNotes", 4000);
  const evidenceDescription = field(formData, "evidenceDescription", 1000);
  const evidenceReference = field(formData, "evidenceReference", 500);
  const allowedTypes = ["new_allocation","regularisation","renewal","change_of_use"];
  if (!uuid.test(personId) || (householdId && !uuid.test(householdId)) ||
      (parcelId && !uuid.test(parcelId)) || !allowedTypes.includes(applicationType) ||
      proposedUse.length < 2) fail("invalid");
  const supabase = await createClient();
  const { data: person, error: personError } = await supabase.schema("makgotla")
    .from("people").select("id").eq("id", personId)
    .eq("authority_id", access.membership.authority_id).eq("person_status","active").maybeSingle();
  if (personError || !person) fail("invalid-person");
  const { error } = await supabase.schema("makgotla").from("land_applications").insert({
    authority_id: access.membership.authority_id,
    applicant_person_id: personId,
    household_id: householdId || null,
    requested_parcel_id: parcelId || null,
    application_type: applicationType,
    proposed_use: proposedUse,
    applicant_notes: notes || null,
    evidence_description: evidenceDescription || null,
    evidence_reference: evidenceReference || null,
    submitted_by: access.user.id,
  });
  if (error) {
    console.error("Land application creation failed", error.code);
    fail(error.code === "23503" ? "invalid-related-record" : "application-failed");
  }
  redirect("/official/land?status=application-created");
}

async function updateApplication(formData: FormData, status: "under_review"|"approved"|"rejected") {
  const access = await requireAdmin();
  const id = field(formData,"applicationId",64);
  const rejectionReason = field(formData,"rejectionReason",2000);
  if (!uuid.test(id) || (status === "rejected" && rejectionReason.length < 2)) fail("invalid");
  const supabase = await createClient();
  const allowed = status === "under_review" ? ["submitted","information_submitted"] : ["submitted","under_review","information_submitted"];
  const { data, error } = await supabase.schema("makgotla").from("land_applications")
    .update({
      status,
      rejection_reason: status === "rejected" ? rejectionReason : null,
      reviewed_by: access.user.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id",id).eq("authority_id",access.membership.authority_id)
    .in("status",allowed).select("id").maybeSingle();
  if (error || !data) {
    console.error("Land application review update failed", error?.code);
    fail("transition-failed");
  }
  redirect("/official/land?status=application-updated");
}
export async function startLandApplicationReview(formData: FormData) {
  await updateApplication(formData,"under_review");
}
export async function approveLandApplication(formData: FormData) {
  await updateApplication(formData,"approved");
}
export async function rejectLandApplication(formData: FormData) {
  await updateApplication(formData,"rejected");
}

export async function allocateLandApplication(formData: FormData) {
  const access = await requireAdmin();
  const applicationId = field(formData,"applicationId",64);
  const parcelId = field(formData,"parcelId",64);
  const basis = field(formData,"allocationBasis",500);
  const effectiveFrom = field(formData,"effectiveFrom",10);
  const effectiveUntil = field(formData,"effectiveUntil",10);
  const notes = field(formData,"allocationNotes",4000);
  if (!uuid.test(applicationId) || !uuid.test(parcelId) || basis.length < 2 ||
      !dateValue(effectiveFrom) || !dateValue(effectiveUntil) ||
      (effectiveUntil && effectiveFrom && effectiveUntil < effectiveFrom)) fail("invalid");
  const supabase = await createClient();
  const { data: application, error: applicationError } = await supabase.schema("makgotla")
    .from("land_applications")
    .select("id,applicant_person_id,household_id,requested_parcel_id,application_type,status")
    .eq("id",applicationId).eq("authority_id",access.membership.authority_id).maybeSingle();
  if (applicationError || !application || application.status !== "approved") fail("application-not-approved");
  if (!["new_allocation","regularisation"].includes(application.application_type)) fail("specialised-workflow-required");
  const selectedParcel = application.requested_parcel_id ?? parcelId;
  if (application.requested_parcel_id && application.requested_parcel_id !== parcelId) fail("parcel-does-not-match");
  const { error } = await supabase.schema("makgotla").from("land_allocations").insert({
    authority_id: access.membership.authority_id,
    application_id: application.id,
    parcel_id: selectedParcel,
    person_id: application.applicant_person_id,
    household_id: application.household_id,
    allocation_basis: basis,
    effective_from: effectiveFrom || undefined,
    effective_until: effectiveUntil || null,
    allocated_by: access.user.id,
    notes: notes || null,
  });
  if (error) {
    console.error("Land allocation failed",error.code);
    fail(error.code === "23505" ? "parcel-already-allocated" : "allocation-failed");
  }
  redirect("/official/land?status=allocation-recorded");
}

export async function recordLandOccupancy(formData: FormData) {
  const access = await requireAdmin();
  const allocationId = field(formData,"allocationId",64);
  const occupiedFrom = field(formData,"occupiedFrom",10);
  const notes = field(formData,"occupancyNotes",4000);
  if (!uuid.test(allocationId) || !dateValue(occupiedFrom)) fail("invalid");
  const supabase = await createClient();
  const { data: allocation, error: allocationError } = await supabase.schema("makgotla")
    .from("land_allocations")
    .select("id,authority_id,parcel_id,person_id,household_id,current_holder_person_id,current_household_id,allocation_status")
    .eq("id",allocationId).eq("authority_id",access.membership.authority_id).maybeSingle();
  if (allocationError || !allocation || !["active","disputed"].includes(allocation.allocation_status)) fail("allocation-not-active");
  const { error } = await supabase.schema("makgotla").from("land_occupancies").insert({
    authority_id: access.membership.authority_id,
    allocation_id: allocation.id,
    parcel_id: allocation.parcel_id,
    person_id: allocation.current_holder_person_id ?? allocation.person_id,
    household_id: allocation.current_household_id ?? allocation.household_id,
    occupied_from: occupiedFrom || undefined,
    occupancy_notes: notes || null,
    recorded_by: access.user.id,
  });
  if (error) {
    console.error("Land occupancy record failed",error.code);
    fail(error.code === "23505" ? "occupancy-exists" : "occupancy-failed");
  }
  redirect("/official/land?status=occupancy-recorded");
}

export async function createLandCase(formData: FormData) {
  const access = await requireAdmin();
  const parcelId = field(formData,"parcelId",64);
  const allocationId = field(formData,"allocationId",64);
  const caseType = field(formData,"caseType",40);
  const caseReference = field(formData,"caseReference",80);
  const summary = field(formData,"caseSummary",240);
  const details = field(formData,"caseDetails",6000);
  const personId = field(formData,"raisedByPersonId",64);
  if (!uuid.test(parcelId) || (allocationId && !uuid.test(allocationId)) ||
      (personId && !uuid.test(personId)) ||
      !["land_dispute","transfer_request","boundary_query","succession_claim","regularisation","other"].includes(caseType) ||
      caseReference.length < 2 || summary.length < 2) fail("invalid");
  const supabase = await createClient();
  const { error } = await supabase.schema("makgotla").from("land_case_records").insert({
    authority_id: access.membership.authority_id,
    parcel_id: parcelId,
    allocation_id: allocationId || null,
    case_type: caseType,
    case_reference: caseReference,
    case_summary: summary,
    case_details: details || null,
    raised_by_person_id: personId || null,
    raised_by_user_id: access.user.id,
    recorded_by: access.user.id,
  });
  if (error) {
    console.error("Land case creation failed",error.code);
    fail(error.code === "23505" ? "duplicate-case-reference" : "case-failed");
  }
  redirect("/official/land?status=case-created");
}

export async function updateLandCase(formData: FormData) {
  const access = await requireAdmin();
  const id = field(formData,"caseId",64);
  const status = field(formData,"caseStatus",20);
  const resolution = field(formData,"resolutionSummary",4000);
  if (!uuid.test(id) || !["open","under_review","resolved","dismissed"].includes(status) ||
      (["resolved","dismissed"].includes(status) && resolution.length < 2)) fail("invalid");
  const supabase = await createClient();
  const { data,error } = await supabase.schema("makgotla").from("land_case_records")
    .update({
      case_status: status,
      resolution_summary: resolution || null,
      resolved_at: ["resolved","dismissed"].includes(status) ? new Date().toISOString() : null,
    })
    .eq("id",id).eq("authority_id",access.membership.authority_id)
    .not("case_status","in","(resolved,dismissed)").select("id").maybeSingle();
  if (error || !data) {
    console.error("Land case update failed",error?.code);
    fail("case-update-failed");
  }
  redirect("/official/land?status=case-updated");
}

export async function addLandApplicationInternalNote(formData: FormData) {
  const access = await requireAdmin();
  const applicationId = field(formData,"applicationId",64);
  const note = field(formData,"note",4000);
  if (!uuid.test(applicationId) || note.length < 2) fail("invalid");
  const supabase = await createClient();
  const { data: application, error: applicationError } = await supabase.schema("makgotla")
    .from("land_applications").select("id")
    .eq("id",applicationId).eq("authority_id",access.membership.authority_id).maybeSingle();
  if (applicationError || !application) fail("invalid");
  const { error } = await supabase.schema("makgotla").from("land_application_internal_notes").insert({
    authority_id:access.membership.authority_id,
    application_id:applicationId,
    note,
    created_by:access.user.id,
  });
  if (error) { console.error("Land internal note creation failed",error.code); fail("note-save-failed"); }
  redirect(`/official/land/applications/${applicationId}?status=note-saved`);
}


export async function requestLandApplicationInformation(formData:FormData){
 const access=await requireAdmin();
 const applicationId=field(formData,"applicationId",64);
 const requestText=field(formData,"requestText",4000);
 const dueDate=field(formData,"dueDate",10);
 if(!uuid.test(applicationId)||requestText.length<2||!dateValue(dueDate))fail("invalid");
 const supabase=await createClient();
 const {data:application,error:applicationError}=await supabase.schema("makgotla").from("land_applications")
  .select("id,status").eq("id",applicationId).eq("authority_id",access.membership.authority_id).maybeSingle();
 if(applicationError||!application||!["submitted","under_review","awaiting_information","information_submitted"].includes(application.status))fail("request-not-allowed");
 const {error}=await supabase.schema("makgotla").from("land_application_information_requests").insert({
  authority_id:access.membership.authority_id,application_id:applicationId,
  request_text:requestText,due_date:dueDate||null,requested_by:access.user.id
 });
 if(error){console.error("Land information request creation failed",error.code);fail("request-create-failed");}
 redirect(`/official/land/applications/${applicationId}?status=information-requested`);
}

export async function closeLandInformationRequest(formData:FormData){
 const access=await requireAdmin();
 const requestId=field(formData,"requestId",64);
 if(!uuid.test(requestId))fail("invalid");
 const supabase=await createClient();
 const {data,error}=await supabase.schema("makgotla").from("land_application_information_requests")
  .update({request_status:"closed",closed_by:access.user.id})
  .eq("id",requestId).eq("authority_id",access.membership.authority_id)
  .eq("request_status","open").select("id").maybeSingle();
 if(error||!data){console.error("Land information request closure failed",error?.code);fail("request-close-failed");}
 redirect("/official/land?status=request-closed");
}

export async function reviewLandApplicationDocument(formData:FormData){
 const access=await requireAdmin();
 const documentId=field(formData,"documentId",64);
 const status=field(formData,"documentStatus",20);
 const note=field(formData,"publicReviewNote",1000);
 if(!uuid.test(documentId)||!["accepted","rejected"].includes(status)||(status==="rejected"&&note.length<2))fail("invalid");
 const supabase=await createClient();
 const {data,error}=await supabase.schema("makgotla").from("land_application_documents")
  .update({document_status:status,public_review_note:note||null,reviewed_by:access.user.id,reviewed_at:new Date().toISOString()})
  .eq("id",documentId).eq("authority_id",access.membership.authority_id)
  .eq("upload_status","available").eq("document_status","pending_review")
  .select("id").maybeSingle();
 if(error||!data){console.error("Land document review failed",error?.code);fail("document-review-failed");}
 redirect("/official/land?status=document-reviewed");
}


export async function createLandChangeRequest(formData:FormData){
 const access=await requireAdmin();
 const allocationId=field(formData,"allocationId",64);
 const changeType=field(formData,"changeType",32);
 const applicantPersonId=field(formData,"applicantPersonId",64);
 const proposedPersonId=field(formData,"proposedPersonId",64);
 const proposedHouseholdId=field(formData,"proposedHouseholdId",64);
 const relationship=field(formData,"relationshipToCurrentHolder",160);
 const claimBasis=field(formData,"claimBasis",1000);
 const evidence=field(formData,"evidenceSummary",2000);
 const notes=field(formData,"applicantNotes",4000);
 const effectiveDate=field(formData,"requestedEffectiveDate",10);
 if(!uuid.test(allocationId)||!uuid.test(applicantPersonId)||!uuid.test(proposedPersonId)||
  (proposedHouseholdId&&!uuid.test(proposedHouseholdId))||
  !["transfer","succession","occupancy_change"].includes(changeType)||
  applicantPersonId===proposedPersonId||!dateValue(effectiveDate))fail("change-invalid");
 const supabase=await createClient();
 const {data:allocation,error:allocationError}=await supabase.schema("makgotla").from("land_allocations")
  .select("id,current_holder_person_id,allocation_status").eq("id",allocationId)
  .eq("authority_id",access.membership.authority_id).maybeSingle();
 if(allocationError||!allocation||allocation.allocation_status!=="active")fail("change-allocation-invalid");
 if(![allocation.current_holder_person_id,proposedPersonId].includes(applicantPersonId))fail("change-applicant-invalid");
 const {data:proposedPerson,error:proposedPersonError}=await supabase.schema("makgotla").from("people")
  .select("id,person_number,person_status").eq("id",proposedPersonId)
  .eq("authority_id",access.membership.authority_id).maybeSingle();
 if(proposedPersonError||!proposedPerson||proposedPerson.person_status!=="active"||!proposedPerson.person_number)fail("change-invalid");
 const {error}=await supabase.schema("makgotla").from("land_change_requests").insert({
  authority_id:access.membership.authority_id,allocation_id:allocation.id,change_type:changeType,
  applicant_person_id:applicantPersonId,current_holder_person_id:allocation.current_holder_person_id,
  proposed_person_id:proposedPersonId,proposed_person_number:proposedPerson.person_number,proposed_household_id:proposedHouseholdId||null,
  relationship_to_current_holder:relationship||null,claim_basis:claimBasis||null,
  evidence_summary:evidence||null,applicant_notes:notes||null,
  requested_effective_date:effectiveDate||null,submitted_by:access.user.id
 });
 if(error){console.error("Land change request creation failed",error.code);fail("change-create-failed");}
 redirect("/official/land?status=change-created");
}

export async function updateLandChangeRequest(formData:FormData){
 const access=await requireAdmin();
 const requestId=field(formData,"changeRequestId",64);
 const status=field(formData,"requestStatus",32);
 const decisionNote=field(formData,"decisionNote",4000);
 if(!uuid.test(requestId)||!["under_review","approved","rejected","awaiting_information"].includes(status)||
  (status==="rejected"&&decisionNote.length<2))fail("change-invalid");
 const supabase=await createClient();
 const {data,error}=await supabase.schema("makgotla").from("land_change_requests")
  .update({request_status:status,decision_note:decisionNote||null})
  .eq("id",requestId).eq("authority_id",access.membership.authority_id)
  .in("request_status",["submitted","under_review","information_submitted"])
  .select("id").maybeSingle();
 if(error||!data){console.error("Land change decision failed",error?.code);fail("change-decision-failed");}
 redirect("/official/land?status=change-updated");
}


export async function reviewLandChangeDocument(formData:FormData){
 const access=await requireAdmin();
 const documentId=field(formData,"documentId",64);
 const reviewStatus=field(formData,"reviewStatus",16);
 const reviewNote=field(formData,"publicReviewNote",2000);
 if(!uuid.test(documentId)||!["accepted","rejected"].includes(reviewStatus)||
  (reviewStatus==="rejected"&&reviewNote.length<2))fail("change-document-review-invalid");
 const supabase=await createClient();
 const {data,error}=await supabase.schema("makgotla").from("land_change_request_documents")
  .update({review_status:reviewStatus,public_review_note:reviewNote||null})
  .eq("id",documentId).eq("authority_id",access.membership.authority_id)
  .eq("upload_status","available").eq("review_status","pending_review")
  .select("id").maybeSingle();
 if(error||!data){console.error("Land change document review failed",error?.code);fail("change-document-review-failed");}
 redirect("/official/land?status=change-document-reviewed");
}


export async function addSuccessionParticipant(formData:FormData){
 const access=await requireAdmin();
 const requestId=field(formData,"changeRequestId",64);
 const personId=field(formData,"personId",64);
 const role=field(formData,"participantRole",32);
 const relationship=field(formData,"relationshipToDeceased",160);
 if(!uuid.test(requestId)||!uuid.test(personId)||!["family_member","claimant","beneficiary","witness","representative"].includes(role))fail("succession-invalid");
 const supabase=await createClient();
 const {error}=await supabase.schema("makgotla").from("land_succession_participants").insert({
  authority_id:access.membership.authority_id,change_request_id:requestId,person_id:personId,
  participant_role:role,relationship_to_deceased:relationship||null,invited_by:access.user.id
 });
 if(error){console.error("Succession participant add failed",error.code);fail("succession-participant-failed");}
 redirect("/official/land?status=succession-participant-added");
}

export async function recordSuccessionConsent(formData:FormData){
 const access=await requireAdmin();
 const participantId=field(formData,"participantId",64);
 const status=field(formData,"consentStatus",32);
 const note=field(formData,"responseNote",2000);
 if(!uuid.test(participantId)||!["consents","objects","no_position","not_applicable"].includes(status)||
  (status==="objects"&&note.length<2))fail("succession-invalid");
 const supabase=await createClient();
 const {data,error}=await supabase.schema("makgotla").from("land_succession_participants")
  .update({participation_status:"responded",consent_status:status,response_note:note||null,responded_by:access.user.id,responded_at:new Date().toISOString()})
  .eq("id",participantId).eq("authority_id",access.membership.authority_id)
  .eq("participation_status","invited").select("id").maybeSingle();
 if(error||!data){console.error("Succession consent record failed",error?.code);fail("succession-consent-failed");}
 redirect("/official/land?status=succession-consent-recorded");
}

export async function addSuccessionVerification(formData:FormData){
 const access=await requireAdmin();
 const requestId=field(formData,"changeRequestId",64);
 const type=field(formData,"verificationType",32);
 const outcome=field(formData,"verificationOutcome",24);
 const findings=field(formData,"findings",4000);
 const reference=field(formData,"evidenceReference",500);
 if(!uuid.test(requestId)||!["identity","relationship","death_record","family_structure","customary_process","allocation_record","other"].includes(type)||
  !["pending","verified","not_verified","inconclusive"].includes(outcome)||findings.length<2)fail("succession-invalid");
 const supabase=await createClient();
 const {error}=await supabase.schema("makgotla").from("land_succession_verifications").insert({
  authority_id:access.membership.authority_id,change_request_id:requestId,verification_type:type,
  outcome,findings,evidence_reference:reference||null,verified_by:access.user.id
 });
 if(error){console.error("Succession verification add failed",error.code);fail("succession-verification-failed");}
 redirect("/official/land?status=succession-verification-added");
}

export async function scheduleSuccessionHearing(formData:FormData){
 const access=await requireAdmin();
 const requestId=field(formData,"changeRequestId",64);
 const reference=field(formData,"hearingReference",80);
 const type=field(formData,"hearingType",32);
 const scheduledAt=field(formData,"scheduledAt",40);
 const venue=field(formData,"venue",240);
 if(!uuid.test(requestId)||reference.length<2||!["succession_review","family_meeting","objection_hearing","mediation","other"].includes(type)||!/^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}$/.test(scheduledAt))fail("succession-invalid");
 const scheduledAtIso=new Date(scheduledAt+":00+02:00").toISOString();
 const supabase=await createClient();
 const {error}=await supabase.schema("makgotla").from("land_succession_hearings").insert({
  authority_id:access.membership.authority_id,change_request_id:requestId,hearing_reference:reference,
  hearing_type:type,scheduled_at:scheduledAtIso,venue:venue||null,recorded_by:access.user.id
 });
 if(error){console.error("Succession hearing schedule failed",error.code);fail("succession-hearing-failed");}
 redirect("/official/land?status=succession-hearing-scheduled");
}

export async function recordSuccessionHearingOutcome(formData:FormData){
 const access=await requireAdmin();
 const hearingId=field(formData,"hearingId",64);
 const status=field(formData,"hearingStatus",24);
 const minutes=field(formData,"minutesSummary",5000);
 const findings=field(formData,"findings",4000);
 if(!uuid.test(hearingId)||!["held","adjourned","cancelled"].includes(status)||(status==="held"&&minutes.length<2))fail("succession-invalid");
 const supabase=await createClient();
 const {data,error}=await supabase.schema("makgotla").from("land_succession_hearings")
  .update({hearing_status:status,minutes_summary:minutes||null,findings:findings||null})
  .eq("id",hearingId).eq("authority_id",access.membership.authority_id)
  .eq("hearing_status","scheduled").select("id").maybeSingle();
 if(error||!data){console.error("Succession hearing outcome failed",error?.code);fail("succession-hearing-failed");}
 redirect("/official/land?status=succession-hearing-updated");
}


export async function resolveSuccessionIssue(formData:FormData){
 const access=await requireAdmin();
 const participantId=field(formData,"participantId",64);
 const status=field(formData,"resolutionStatus",24);
 const note=field(formData,"resolutionNote",2000);
 if(!uuid.test(participantId)||!["resolved","withdrawn"].includes(status)||note.length<2)fail("succession-invalid");
 const supabase=await createClient();
 const {data,error}=await supabase.schema("makgotla").from("land_succession_participants")
  .update({resolution_status:status,resolution_note:note,resolved_by:access.user.id,resolved_at:new Date().toISOString()})
  .eq("id",participantId).eq("authority_id",access.membership.authority_id).eq("resolution_status","pending")
  .select("id").maybeSingle();
 if(error||!data){console.error("Succession issue resolution failed",error?.code);fail("succession-resolution-failed");}
 redirect("/official/land?status=succession-issue-resolved");
}

/** Record attendance against an interested party in this hearing's case. */
export async function recordSuccessionAttendance(formData: FormData) {
 const access = await requireAdmin();
 const hearingId = field(formData, "hearingId", 64);
 const personId = field(formData, "personId", 64);
 const status = field(formData, "attendanceStatus", 24);
 const statement = field(formData, "statementSummary", 4000);
 if (!uuid.test(hearingId) || !uuid.test(personId) ||
     !["invited","present","absent","excused"].includes(status)) fail("succession-invalid");
 const db = await createClient();
 const {data: hearing, error: hearingError} = await db.schema("makgotla").from("land_succession_hearings")
  .select("id,change_request_id,hearing_status").eq("id",hearingId)
  .eq("authority_id",access.membership.authority_id).maybeSingle();
 if (hearingError || !hearing || hearing.hearing_status !== "scheduled") fail("succession-attendance-failed");
 const {data: participant, error: participantError} = await db.schema("makgotla").from("land_succession_participants")
  .select("id").eq("authority_id",access.membership.authority_id)
  .eq("change_request_id",hearing.change_request_id).eq("person_id",personId).limit(1).maybeSingle();
 if (participantError || !participant) fail("succession-attendance-failed");
 const {error} = await db.schema("makgotla").from("land_succession_hearing_participants").upsert({
  authority_id:access.membership.authority_id, hearing_id:hearingId, person_id:personId,
  attendance_status:status, statement_summary:statement||null, recorded_by:access.user.id,
  recorded_at:new Date().toISOString()
 },{onConflict:"hearing_id,person_id"});
 if (error) { console.error("Succession attendance failed",error.code); fail("succession-attendance-failed"); }
 redirect("/official/land?status=succession-attendance-saved");
}

export async function addSuccessionEvidence(formData: FormData) {
 const access=await requireAdmin();
 const requestId=field(formData,"changeRequestId",64), hearing=field(formData,"hearingId",64), participant=field(formData,"participantId",64);
 const type=field(formData,"evidenceType",32), reference=field(formData,"evidenceReference",500), summary=field(formData,"summary",4000);
 if(!uuid.test(requestId)||(hearing&&!uuid.test(hearing))||(participant&&!uuid.test(participant))||
 !["witness_statement","document_reference","oral_evidence","other"].includes(type)||reference.length<2||summary.length<2) fail("evidence-invalid");
 const db=await createClient();
 const {error}=await db.schema("makgotla").from("land_succession_evidence").insert({
 authority_id:access.membership.authority_id,change_request_id:requestId,hearing_id:hearing||null,participant_id:participant||null,
 evidence_type:type,evidence_reference:reference,summary,recorded_by:access.user.id
 });
 if(error){console.error("Evidence recording failed",error.code);fail("evidence-failed");}
 redirect("/official/land?status=evidence-saved");
}

export async function reviewSuccessionEvidence(formData: FormData) {
 const access=await requireAdmin();
 const id=field(formData,"evidenceId",64), status=field(formData,"reviewStatus",24), note=field(formData,"reviewNote",2000);
 if(!uuid.test(id)||!["verified","inconclusive","not_verified"].includes(status)||note.length<2) fail("evidence-invalid");
 const db=await createClient();
 const {data,error}=await db.schema("makgotla").from("land_succession_evidence")
 .update({review_status:status,review_note:note,reviewed_by:access.user.id,reviewed_at:new Date().toISOString()})
 .eq("id",id).eq("authority_id",access.membership.authority_id).eq("review_status","pending").select("id").maybeSingle();
 if(error||!data){console.error("Evidence review failed",error?.code);fail("evidence-failed");}
 redirect("/official/land?status=evidence-reviewed");
}
