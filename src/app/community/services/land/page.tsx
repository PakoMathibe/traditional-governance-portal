import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { submitLandApplication, respondToLandInformationRequest, submitLandChangeRequest, respondToLandChangeRequest } from "./actions";
import { EvidenceUploadForm } from "./evidence-upload-form";
import { ChangeEvidenceUploadForm } from "./change-evidence-upload-form";

type SelfLink={authority_id:string;person_id:string};
type Person={id:string;authority_id:string;legal_first_name:string;legal_surname:string;date_of_birth:string|null;person_status:string};
type Membership={authority_id:string;person_id:string;membership_status:string;starts_at:string|null;ends_at:string|null};
type HouseholdMembership={id:string;authority_id:string;person_id:string;household_id:string;membership_status:string;starts_at:string|null;ends_at:string|null};
type Household={id:string;authority_id:string;household_name:string|null;household_code:string|null;village_or_area:string|null};
type Application={id:string;authority_id:string;applicant_person_id:string;household_id:string|null;application_number:string;application_type:string;proposed_use:string;status:string;submitted_at:string;rejection_reason:string|null};
type Event={id:number;application_id:string;event_type:string;to_status:string;public_note:string|null;occurred_at:string};
type InformationRequest={id:string;application_id:string;request_text:string;due_date:string|null;request_status:string;requested_at:string;response_text:string|null;responded_at:string|null};
type ApplicationDocument={id:string;application_id:string;information_request_id:string|null;document_category:string;original_file_name:string;storage_path:string;mime_type:string;size_bytes:number;uploaded_at:string;upload_status:string;document_status:string;public_review_note:string|null};
type LandChangeRequest={id:string;authority_id:string;allocation_id:string;change_type:string;applicant_person_id:string;current_holder_person_id:string;proposed_person_id:string;proposed_person_number:string;relationship_to_current_holder:string|null;claim_basis:string;evidence_summary:string;applicant_notes:string|null;requested_effective_date:string|null;request_status:string;applicant_response:string|null;responded_at:string|null;decision_note:string|null;submitted_at:string;applied_at:string|null};
type LandChangeEvent={id:string;change_request_id:string;event_type:string;from_status:string|null;to_status:string;public_note:string|null;occurred_at:string};
type LandChangeDocument={id:string;authority_id:string;change_request_id:string;document_category:string;original_file_name:string;storage_path:string;mime_type:string;size_bytes:number;uploaded_at:string;upload_status:string;review_status:string;public_review_note:string|null};
const field="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-800";
const label="mb-1.5 block text-sm font-medium text-stone-700";
const button="rounded-lg bg-forest-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest-800";
const pill=(s:string)=>"inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize "+(s==="allocated"||s==="approved"||s==="accepted"?"bg-emerald-50 text-emerald-800":s==="rejected"?"bg-red-50 text-red-800":s==="awaiting_information"?"bg-amber-50 text-amber-900":"bg-stone-100 text-stone-700");
const messages:Record<string,string>={
 "document-uploaded":"Your supporting document was uploaded securely.","response-submitted":"Your response has been sent to the authority.","invalid-document":"Choose a PDF, JPG or PNG file up to 10 MB.","document-save-failed":"The document record could not be created.","document-upload-failed":"The file upload failed. Please try again.","document-processing-failed":"The file was uploaded but its record could not be finalised. Contact the authority.","request-not-open":"That information request is no longer open.","application-not-found":"The application could not be found.","response-failed":"Your response could not be submitted. Refresh and try again.",
 "change-submitted":"Your land change request has been submitted for authority review.",
 "change-response-submitted":"Your response has been sent to the authority.",
 "change-invalid":"Check the required change request details.",
 "change-allocation-invalid":"The allocation number could not be verified or the allocation is not eligible for a change request.",
 "change-proposed-person-invalid":"The proposed person must be active and linked to you through a verified relationship or shared household, and must differ from the current holder.",
 "change-submit-failed":"The change request could not be submitted. Refresh and try again.",
 "change-duplicate":"A similar change request may already exist. Contact the authority.",
 "change-response-invalid":"Enter the information requested by the authority.",
 "change-request-not-open":"This request is no longer awaiting information.",
 "change-response-failed":"Your response could not be submitted. Refresh and try again.",
 submitted:"Your land application has been submitted. Keep the reference for your records.",
 invalid:"Check the required fields and try again.",
 "identity-not-verified":"Your login must be linked to a verified person record before applying online.",
 "person-not-eligible":"Your person record must be active and have a recorded date of birth.",
 "adult-applicant-required":"Online applications currently support verified adult applicants only.",
 "active-membership-required":"An active community membership is required before applying.",
 "invalid-household-link":"The selected household membership could not be verified.",
 "submission-failed":"The application could not be submitted. Refresh and try again."
};
function dateLabel(v:string){return new Date(v).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg",dateStyle:"medium",timeStyle:"short"});}
export default async function CommunityLandPage({searchParams}:{searchParams:Promise<{status?:string}>}){
 const supabase=await createClient();
 const {data:{user},error:userError}=await supabase.auth.getUser();
 if(userError||!user)redirect("/login");
 const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Johannesburg"}).format(new Date());
 const linkResult=await supabase.schema("makgotla").from("person_account_links").select("authority_id,person_id")
  .eq("user_id",user.id).eq("link_type","self").eq("verification_status","verified").limit(100);
 const links=(linkResult.data??[]) as SelfLink[],personIds=[...new Set(links.map(x=>x.person_id))];
 let people:Person[]=[],memberships:Membership[]=[],householdMemberships:HouseholdMembership[]=[],households:Household[]=[],applications:Application[]=[],events:Event[]=[],informationRequests:InformationRequest[]=[],documents:ApplicationDocument[]=[],changeRequests:LandChangeRequest[]=[],changeEvents:LandChangeEvent[]=[],changeDocuments:LandChangeDocument[]=[];
 let loadError=Boolean(linkResult.error);
 if(personIds.length){
  const [pr,mr,hmr]=await Promise.all([
   supabase.schema("makgotla").from("people").select("id,authority_id,legal_first_name,legal_surname,date_of_birth,person_status").in("id",personIds),
   supabase.schema("makgotla").from("community_memberships").select("authority_id,person_id,membership_status,starts_at,ends_at").in("person_id",personIds).eq("membership_status","active"),
   supabase.schema("makgotla").from("household_memberships").select("id,authority_id,person_id,household_id,membership_status,starts_at,ends_at").in("person_id",personIds).eq("membership_status","active")
  ]);
  people=(pr.data??[]) as Person[];memberships=(mr.data??[]) as Membership[];householdMemberships=(hmr.data??[]) as HouseholdMembership[];
  loadError=loadError||Boolean(pr.error||mr.error||hmr.error);
 }
 const cutoff=new Date(today+"T00:00:00Z");cutoff.setUTCFullYear(cutoff.getUTCFullYear()-18);
 const eligible=links.map(link=>{
  const person=people.find(p=>p.id===link.person_id&&p.authority_id===link.authority_id);
  const membership=memberships.find(m=>m.person_id===link.person_id&&m.authority_id===link.authority_id&&(!m.starts_at||m.starts_at<=today)&&(!m.ends_at||m.ends_at>=today));
  return {link,person,active:Boolean(membership),adult:Boolean(person?.date_of_birth&&person.date_of_birth<=cutoff.toISOString().slice(0,10))};
 }).filter(x=>x.person?.person_status==="active"&&x.active&&x.adult);
 const householdIds=[...new Set(householdMemberships.filter(h=>eligible.some(e=>e.link.person_id===h.person_id&&e.link.authority_id===h.authority_id)&&(!h.starts_at||h.starts_at<=today)&&(!h.ends_at||h.ends_at>=today)).map(h=>h.household_id))];
 if(householdIds.length){const {data,error}=await supabase.schema("makgotla").from("households").select("id,authority_id,household_name,household_code,village_or_area").in("id",householdIds);households=(data??[]) as Household[];loadError=loadError||Boolean(error);}
 if(personIds.length){
  const {data,error}=await supabase.schema("makgotla").from("land_applications").select("id,authority_id,applicant_person_id,household_id,application_number,application_type,proposed_use,status,submitted_at,rejection_reason").in("applicant_person_id",personIds).order("submitted_at",{ascending:false}).limit(500);
  applications=(data??[]) as Application[];loadError=loadError||Boolean(error);
 }
 const appIds=applications.map(a=>a.id);
 if(appIds.length){const {data,error}=await supabase.schema("makgotla").from("land_application_events").select("id,application_id,event_type,to_status,public_note,occurred_at").in("application_id",appIds).order("occurred_at",{ascending:false}).limit(2000);events=(data??[]) as Event[];loadError=loadError||Boolean(error);}
 if(appIds.length){
  const [rr,dr]=await Promise.all([
   supabase.schema("makgotla").from("land_application_information_requests").select("id,application_id,request_text,due_date,request_status,requested_at,response_text,responded_at").in("application_id",appIds).order("requested_at",{ascending:false}),
   supabase.schema("makgotla").from("land_application_documents").select("id,application_id,information_request_id,document_category,original_file_name,storage_path,mime_type,size_bytes,uploaded_at,upload_status,document_status,public_review_note").in("application_id",appIds).order("uploaded_at",{ascending:false})
  ]);
  informationRequests=(rr.data??[]) as InformationRequest[];documents=(dr.data??[]) as ApplicationDocument[];
  loadError=loadError||Boolean(rr.error||dr.error);
 }
 const changeRequestIds:string[]=[];
 if(personIds.length){
  const {data,error}=await supabase.schema("makgotla").from("land_change_requests")
   .select("id,authority_id,allocation_id,change_type,applicant_person_id,current_holder_person_id,proposed_person_id,proposed_person_number,relationship_to_current_holder,claim_basis,evidence_summary,applicant_notes,requested_effective_date,request_status,applicant_response,responded_at,decision_note,submitted_at,applied_at")
   .in("applicant_person_id",personIds).order("submitted_at",{ascending:false}).limit(500);
  changeRequests=(data??[]) as LandChangeRequest[];loadError=loadError||Boolean(error);
 }
 changeRequestIds.push(...changeRequests.map(r=>r.id));
 if(changeRequestIds.length){
  const [eventResult,documentResult]=await Promise.all([
   supabase.schema("makgotla").from("land_change_request_events").select("id,change_request_id,event_type,from_status,to_status,public_note,occurred_at").in("change_request_id",changeRequestIds).order("occurred_at",{ascending:false}).limit(2000),
   supabase.schema("makgotla").from("land_change_request_documents").select("id,authority_id,change_request_id,document_category,original_file_name,storage_path,mime_type,size_bytes,uploaded_at,upload_status,review_status,public_review_note").in("change_request_id",changeRequestIds).order("uploaded_at",{ascending:false})
  ]);
  changeEvents=(eventResult.data??[]) as LandChangeEvent[];changeDocuments=(documentResult.data??[]) as LandChangeDocument[];
  loadError=loadError||Boolean(eventResult.error||documentResult.error);
 }
 const signedChangeDocumentUrls:Record<string,string>={};
 await Promise.all(changeDocuments.filter(d=>d.upload_status==="available").map(async d=>{
  const {data}=await supabase.storage.from("makgotla-land-evidence").createSignedUrl(d.storage_path,300);
  if(data?.signedUrl)signedChangeDocumentUrls[d.id]=data.signedUrl;
 }));
 const signedDocumentUrls:Record<string,string>={};
 await Promise.all(documents.filter((d)=>d.upload_status==="available").map(async(d)=>{
  const {data}=await supabase.storage.from("makgotla-land-evidence").createSignedUrl(d.storage_path,300);
  if(data?.signedUrl)signedDocumentUrls[d.id]=data.signedUrl;
 }));
 const params=await searchParams,message=params.status?messages[params.status]:undefined;
 const name=(p:Person)=>p.legal_first_name+" "+p.legal_surname;
 const householdName=(id:string|null)=>{const h=households.find(x=>x.id===id);return h?[h.household_name??h.household_code??"Household",h.village_or_area].filter(Boolean).join(" · "):"No household link";};
 return <main className="min-h-screen bg-[#f7f6f1]">
  <header className="border-b border-stone-200 bg-white"><div className="mx-auto max-w-5xl px-5 py-5 sm:px-8"><Link href="/" className="text-sm font-semibold text-forest-800">← Makgotla home</Link><h1 className="mt-2 text-2xl font-semibold text-forest-950">Land and PTO applications</h1><p className="mt-1 text-sm text-stone-500">Apply for a land allocation and track your authority&apos;s recorded decisions</p></div></header>
  <div className="mx-auto max-w-5xl space-y-7 px-5 py-8 sm:px-8">
   <Link href="/community/services/succession-inbox" className="inline-block rounded-lg border border-forest-800 px-4 py-2 text-sm font-semibold text-forest-900">Succession notifications</Link>
   <Link href="/community/services/family-participation" className="inline-block rounded-lg bg-forest-950 px-4 py-2 text-sm font-semibold text-white">Family succession invitations</Link>
   {message?<p role="status" className="rounded-lg border border-stone-200 bg-white px-4 py-3 text-sm">{message}</p>:null}
   {loadError?<p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">Some account or application information could not be loaded. Refresh before submitting.</p>:null}
   {eligible.length===0?<section className="rounded-2xl border border-stone-200 bg-white p-6"><h2 className="font-semibold text-forest-950">Online application is not available for this account yet</h2><p className="mt-2 text-sm leading-6 text-stone-600">Online applications currently require a verified link to an active adult person record and active community membership. If your registration is still being reviewed, contact your traditional authority for assistance. Guardian-assisted and assisted applications are not yet available online.</p><Link href="/register" className="mt-4 inline-flex rounded-lg bg-forest-950 px-4 py-2.5 text-sm font-semibold text-white">Community registration</Link></section>:eligible.map(({link,person})=>{if(!person)return null;const ownHouseholds=householdMemberships.filter(h=>h.person_id===person.id&&h.authority_id===link.authority_id&&(!h.starts_at||h.starts_at<=today)&&(!h.ends_at||h.ends_at>=today));const ownApps=applications.filter(a=>a.applicant_person_id===person.id&&a.authority_id===link.authority_id);return <section key={person.id+link.authority_id} className="space-y-5 rounded-2xl border border-stone-200 bg-white p-6">
    <div><p className="text-xs font-semibold uppercase tracking-wider text-forest-700">Verified applicant</p><h2 className="mt-1 text-lg font-semibold text-forest-950">{name(person)}</h2><p className="mt-1 text-sm text-stone-500">Applications are linked to this person record and authority.</p></div>
    <form action={submitLandApplication} className="grid gap-4 sm:grid-cols-2">
     <input type="hidden" name="personId" value={person.id}/>
     <div className="sm:col-span-2"><label className={label}>Household (optional)</label><select name="householdMembershipId" className={field}><option value="">No household link</option>{ownHouseholds.map(h=><option key={h.id} value={h.id}>{householdName(h.household_id)}</option>)}</select></div>
     <div className="sm:col-span-2"><label className={label}>What do you intend to use the land for? *</label><textarea name="proposedUse" required minLength={2} maxLength={500} rows={3} className={field} placeholder="For example: residential home for my household, subsistence agriculture, or another proposed use"/></div>
     <div className="sm:col-span-2"><label className={label}>Additional information</label><textarea name="applicantNotes" maxLength={4000} rows={3} className={field}/></div>
     <div><label className={label}>Supporting evidence description</label><input name="evidenceDescription" maxLength={1000} className={field} placeholder="Describe the document or evidence"/></div>
     <div><label className={label}>Evidence reference (if available)</label><input name="evidenceReference" maxLength={500} className={field}/></div>
     <div className="sm:col-span-2 rounded-lg bg-stone-50 p-3 text-xs leading-5 text-stone-600">Submitting this application does not reserve land, guarantee an allocation, or establish ownership. The authority will review the application and record any decision separately. Do not enter sensitive identity numbers or attach confidential documents in this text field.</div>
     <button disabled={loadError} className={button}>Submit land application</button>
    </form>
    <div className="border-t border-stone-100 pt-5">
     <h3 className="font-semibold text-forest-950">Transfer, succession and occupancy change</h3>
     <p className="mt-1 text-sm leading-6 text-stone-600">Submit a request against an existing allocation. You may apply as the current holder or as the proposed successor / occupier, provided your person record is verified. The authority must review the claim before any administrative register changes.</p>
     <form action={submitLandChangeRequest} className="mt-4 grid gap-3 rounded-xl border border-stone-200 bg-stone-50 p-4 sm:grid-cols-2">
      <input type="hidden" name="personId" value={person.id}/>
      <div><label className={label}>Existing allocation / PTO reference *</label><input name="allocationNumber" required maxLength={40} className={field} placeholder="For example: PTO-2026-000123"/></div>
      <div><label className={label}>Request type *</label><select name="changeType" required className={field}><option value="transfer">Transfer of administrative allocation</option><option value="succession">Succession claim</option><option value="occupancy_change">Change of occupier only</option></select></div>
      <div><label className={label}>Proposed person&apos;s person number *</label><input name="proposedPersonNumber" required maxLength={40} className={field} placeholder="Person number in Makgotla"/></div>
      <div><label className={label}>Relationship to current holder</label><input name="relationshipToCurrentHolder" maxLength={160} className={field} placeholder="For example: child, spouse, transferee"/></div>
      <div className="sm:col-span-2"><label className={label}>Basis of the request *</label><textarea name="claimBasis" required minLength={2} maxLength={1000} rows={2} className={field} placeholder="Explain why the transfer, succession or occupancy change is being requested."/></div>
      <div className="sm:col-span-2"><label className={label}>Supporting evidence summary *</label><textarea name="evidenceSummary" required minLength={2} maxLength={2000} rows={2} className={field} placeholder="Describe the supporting records you will attach, such as consent, death notice or proof of relationship."/></div>
      <div><label className={label}>Requested effective date (optional)</label><input name="requestedEffectiveDate" type="date" className={field}/></div>
      <div><label className={label}>Additional notes</label><input name="applicantNotes" maxLength={4000} className={field}/></div>
      <p className="sm:col-span-2 text-xs leading-5 text-stone-600">The allocation and proposed person must be verified in your authority records. For privacy, the proposed person must be linked to you by a verified relationship or shared household. Submitting a request does not transfer registered ownership or guarantee approval.</p>
      <button disabled={loadError} className={button+" sm:col-span-2"}>Submit change request</button>
     </form>
     <div className="mt-4 space-y-3">
      {changeRequests.filter(r=>r.applicant_person_id===person.id&&r.authority_id===link.authority_id).length===0?<p className="text-sm text-stone-500">You have not submitted a transfer, succession or occupancy change request.</p>:changeRequests.filter(r=>r.applicant_person_id===person.id&&r.authority_id===link.authority_id).map(r=>{
       const docs=changeDocuments.filter(d=>d.change_request_id===r.id);
       const history=changeEvents.filter(e=>e.change_request_id===r.id);
       return <article key={r.id} className="rounded-xl border border-stone-200 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-xs font-semibold uppercase tracking-wider text-forest-700">{r.change_type.replaceAll("_"," ")}</p><p className="mt-1 text-sm font-semibold text-forest-950">Proposed person: {r.proposed_person_number}</p><p className="mt-1 text-xs text-stone-500">Submitted {dateLabel(r.submitted_at)}{r.requested_effective_date?" · Requested effective "+r.requested_effective_date:""}</p></div><span className={pill(r.request_status)}>{r.request_status.replaceAll("_"," ")}</span></div>
        {r.relationship_to_current_holder?<p className="mt-2 text-sm text-stone-700">Relationship: {r.relationship_to_current_holder}</p>:null}
        <div className="mt-3 rounded-lg bg-stone-50 p-3 text-sm"><strong>Request basis</strong><p className="mt-1 whitespace-pre-wrap">{r.claim_basis}</p><strong className="mt-2 block">Evidence summary</strong><p className="mt-1 whitespace-pre-wrap">{r.evidence_summary}</p>{r.applicant_notes?<p className="mt-2 whitespace-pre-wrap">{r.applicant_notes}</p>:null}</div>
        {r.applicant_response?<p className="mt-3 rounded-lg bg-stone-50 p-3 text-sm"><strong>Your response:</strong><br/>{r.applicant_response}</p>:null}
        {r.decision_note?<p className="mt-3 rounded-lg bg-stone-50 p-3 text-sm"><strong>Authority decision note:</strong><br/>{r.decision_note}</p>:null}
        {r.applied_at?<p className="mt-2 text-xs font-semibold text-emerald-800">Administrative allocation / occupancy record updated. This does not establish registered title.</p>:null}
        <div className="mt-3 rounded-lg border border-stone-200 p-3"><h4 className="text-sm font-semibold text-forest-950">Supporting evidence</h4>{docs.length===0?<p className="mt-2 text-xs text-stone-500">No evidence files uploaded yet.</p>:docs.map(d=><div key={d.id} className="mt-2 rounded-lg bg-stone-50 p-3"><div className="flex flex-wrap justify-between gap-2"><p className="text-sm font-medium">{d.original_file_name}</p><span className={pill(d.review_status)}>{d.review_status.replaceAll("_"," ")}</span></div><p className="mt-1 text-xs text-stone-500">{d.document_category.replaceAll("_"," ")} · {(d.size_bytes/1024/1024).toFixed(2)} MB</p>{signedChangeDocumentUrls[d.id]?<a href={signedChangeDocumentUrls[d.id]} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-semibold text-forest-800 underline">Open secure file</a>:<p className="mt-1 text-xs text-stone-500">File is not currently available.</p>}{d.public_review_note?<p className="mt-2 text-xs text-stone-700">Official feedback: {d.public_review_note}</p>:null}</div>)}
         {["submitted","under_review","awaiting_information","information_submitted"].includes(r.request_status)?<ChangeEvidenceUploadForm changeRequestId={r.id} authorityId={r.authority_id}/>:null}
        </div>
        {r.request_status==="awaiting_information"?<form action={respondToLandChangeRequest} className="mt-3 space-y-2"><input type="hidden" name="changeRequestId" value={r.id}/><label className={label}>Response to the authority&apos;s request *</label><textarea name="applicantResponse" required minLength={2} maxLength={4000} rows={3} className={field} placeholder="Provide the requested clarification or information."/><button className={button}>Submit response</button></form>:null}
        {history.length?<details className="mt-3"><summary className="cursor-pointer text-xs font-semibold text-forest-800">Request timeline ({history.length})</summary><ol className="mt-2 space-y-2">{history.map(e=><li key={e.id} className="text-xs text-stone-600">{dateLabel(e.occurred_at)} · {e.event_type.replaceAll("_"," ")}{e.public_note?" · "+e.public_note:""}</li>)}</ol></details>:null}
       </article>;
      })}
     </div>
    </div>
    <div className="border-t border-stone-100 pt-5"><h3 className="font-semibold text-forest-950">Your application history</h3>{ownApps.length===0?<p className="mt-3 text-sm text-stone-500">You have not submitted a land application through Makgotla.</p>:<div className="mt-3 space-y-3">{ownApps.map(a=>{const history=events.filter(e=>e.application_id===a.id);return <article key={a.id} className="rounded-xl border border-stone-200 p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-xs font-semibold text-forest-700">{a.application_number}</p><p className="mt-1 text-sm font-medium text-forest-950">{a.application_type.replaceAll("_"," ")}</p><p className="mt-1 text-xs text-stone-500">Submitted {dateLabel(a.submitted_at)} · {householdName(a.household_id)}</p></div><span className={pill(a.status)}>{a.status.replaceAll("_"," ")}</span></div><p className="mt-3 whitespace-pre-wrap text-sm text-stone-700">{a.proposed_use}</p>
 <section className="mt-4 rounded-lg border border-stone-200 p-3"><h4 className="text-sm font-semibold text-forest-950">Requests from your authority</h4>{informationRequests.filter((r)=>r.application_id===a.id).length===0?<p className="mt-2 text-xs text-stone-500">There are no requests for additional information.</p>:<div className="mt-3 space-y-3">{informationRequests.filter((r)=>r.application_id===a.id).map((r)=><div key={r.id} className="rounded-lg bg-stone-50 p-3"><div className="flex flex-wrap justify-between gap-2"><p className="text-sm font-medium text-stone-800">{r.request_text}</p><span className={pill(r.request_status)}>{r.request_status.replaceAll("_"," ")}</span></div><p className="mt-1 text-xs text-stone-500">Received {dateLabel(r.requested_at)}{r.due_date?" · Requested by "+r.due_date:""}</p>{r.response_text?<p className="mt-2 whitespace-pre-wrap rounded-md bg-white p-3 text-sm text-stone-700">Your response: {r.response_text}</p>:null}{r.request_status==="open"?<form action={respondToLandInformationRequest} className="mt-3 space-y-2"><input type="hidden" name="requestId" value={r.id}/><label className={label}>Your response</label><textarea name="responseText" required minLength={2} maxLength={4000} rows={3} className={field} placeholder="Provide the information requested above"/><button className="rounded-lg bg-forest-950 px-3 py-2 text-xs font-semibold text-white">Submit response</button></form>:null}</div>)}</div>}</section>
 <section className="mt-4 rounded-lg border border-stone-200 p-3"><h4 className="text-sm font-semibold text-forest-950">Supporting documents</h4><p className="mt-1 text-xs text-stone-500">PDF, JPG or PNG. Maximum 10 MB per file. Files are private and only visible to you and authorised officials.</p>{documents.filter((d)=>d.application_id===a.id).map((d)=><div key={d.id} className="mt-2 rounded-lg bg-stone-50 p-3"><div className="flex flex-wrap justify-between gap-2"><p className="text-sm font-medium text-stone-800">{d.original_file_name}</p><span className={pill(d.document_status)}>{d.document_status.replaceAll("_"," ")}</span></div><p className="mt-1 text-xs text-stone-500">{d.document_category.replaceAll("_"," ")} · {(d.size_bytes/1024/1024).toFixed(2)} MB</p>{signedDocumentUrls[d.id]?<a href={signedDocumentUrls[d.id]} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-semibold text-forest-800 underline">Open secure file</a>:<p className="mt-1 text-xs text-stone-500">File is not currently available.</p>}{d.public_review_note?<p className="mt-2 text-xs text-stone-700">Official feedback: {d.public_review_note}</p>:null}</div>)}<EvidenceUploadForm applicationId={a.id} requestOptions={informationRequests.filter((r)=>r.application_id===a.id&&["open","responded"].includes(r.request_status)).map((r)=>({id:r.id,label:r.request_text.slice(0,90)}))}/></section>{a.rejection_reason?<p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">Decision reason: {a.rejection_reason}</p>:null}{history.length?<details className="mt-3"><summary className="cursor-pointer text-xs font-semibold text-forest-800">Application timeline ({history.length})</summary><ol className="mt-2 space-y-2">{history.map(e=><li key={e.id} className="text-xs text-stone-600">{dateLabel(e.occurred_at)} · {e.event_type.replaceAll("_"," ")}{e.public_note?" · "+e.public_note:""}</li>)}</ol></details>:null}</article>})}</div>}</div>
   </section>})}
   <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950"><strong>Please note:</strong> An allocation or Permission to Occupy record is an administrative record of the traditional authority. It is not a deed of transfer or proof of registered title. Renewal, change-of-use, guardian-assisted and appeal workflows are not yet enabled for online submission.</div>
  </div>
 </main>;
}
