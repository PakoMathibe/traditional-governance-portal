import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { submitLandApplication, uploadLandApplicationDocument, respondToLandInformationRequest } from "./actions";

type SelfLink={authority_id:string;person_id:string};
type Person={id:string;authority_id:string;legal_first_name:string;legal_surname:string;date_of_birth:string|null;person_status:string};
type Membership={authority_id:string;person_id:string;membership_status:string;starts_at:string|null;ends_at:string|null};
type HouseholdMembership={id:string;authority_id:string;person_id:string;household_id:string;membership_status:string;starts_at:string|null;ends_at:string|null};
type Household={id:string;authority_id:string;household_name:string|null;household_code:string|null;village_or_area:string|null};
type Application={id:string;authority_id:string;applicant_person_id:string;household_id:string|null;application_number:string;application_type:string;proposed_use:string;status:string;submitted_at:string;rejection_reason:string|null};
type Event={id:number;application_id:string;event_type:string;to_status:string;public_note:string|null;occurred_at:string};
const field="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-800";
const label="mb-1.5 block text-sm font-medium text-stone-700";
const button="rounded-lg bg-forest-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest-800";
const pill=(s:string)=>"inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize "+(s==="allocated"||s==="approved"||s==="accepted"?"bg-emerald-50 text-emerald-800":s==="rejected"?"bg-red-50 text-red-800":s==="awaiting_information"?"bg-amber-50 text-amber-900":"bg-stone-100 text-stone-700");
const messages:Record<string,string>={
 "document-uploaded":"Your supporting document was uploaded securely.","response-submitted":"Your response has been sent to the authority.","invalid-document":"Choose a PDF, JPG or PNG file up to 10 MB.","document-save-failed":"The document record could not be created.","document-upload-failed":"The file upload failed. Please try again.","document-processing-failed":"The file was uploaded but its record could not be finalised. Contact the authority.","request-not-open":"That information request is no longer open.","application-not-found":"The application could not be found.","response-failed":"Your response could not be submitted. Refresh and try again.",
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
 let people:Person[]=[],memberships:Membership[]=[],householdMemberships:HouseholdMembership[]=[],households:Household[]=[],applications:Application[]=[],events:Event[]=[],informationRequests:any[]=[],documents:any[]=[];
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
  informationRequests=rr.data??[];documents=dr.data??[];
  loadError=loadError||Boolean(rr.error||dr.error);
 }
 const signedDocumentUrls:Record<string,string>={};
 await Promise.all(documents.filter((d:any)=>d.upload_status==="available").map(async(d:any)=>{
  const {data}=await supabase.storage.from("makgotla-land-evidence").createSignedUrl(d.storage_path,300);
  if(data?.signedUrl)signedDocumentUrls[d.id]=data.signedUrl;
 }));
 const params=await searchParams,message=params.status?messages[params.status]:undefined;
 const name=(p:Person)=>p.legal_first_name+" "+p.legal_surname;
 const householdName=(id:string|null)=>{const h=households.find(x=>x.id===id);return h?[h.household_name??h.household_code??"Household",h.village_or_area].filter(Boolean).join(" · "):"No household link";};
 return <main className="min-h-screen bg-[#f7f6f1]">
  <header className="border-b border-stone-200 bg-white"><div className="mx-auto max-w-5xl px-5 py-5 sm:px-8"><Link href="/" className="text-sm font-semibold text-forest-800">← Makgotla home</Link><h1 className="mt-2 text-2xl font-semibold text-forest-950">Land and PTO applications</h1><p className="mt-1 text-sm text-stone-500">Apply for a land allocation and track your authority's recorded decisions</p></div></header>
  <div className="mx-auto max-w-5xl space-y-7 px-5 py-8 sm:px-8">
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
    <div className="border-t border-stone-100 pt-5"><h3 className="font-semibold text-forest-950">Your application history</h3>{ownApps.length===0?<p className="mt-3 text-sm text-stone-500">You have not submitted a land application through Makgotla.</p>:<div className="mt-3 space-y-3">{ownApps.map(a=>{const history=events.filter(e=>e.application_id===a.id);return <article key={a.id} className="rounded-xl border border-stone-200 p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-xs font-semibold text-forest-700">{a.application_number}</p><p className="mt-1 text-sm font-medium text-forest-950">{a.application_type.replaceAll("_"," ")}</p><p className="mt-1 text-xs text-stone-500">Submitted {dateLabel(a.submitted_at)} · {householdName(a.household_id)}</p></div><span className={pill(a.status)}>{a.status.replaceAll("_"," ")}</span></div><p className="mt-3 whitespace-pre-wrap text-sm text-stone-700">{a.proposed_use}</p>
 <section className="mt-4 rounded-lg border border-stone-200 p-3"><h4 className="text-sm font-semibold text-forest-950">Requests from your authority</h4>{informationRequests.filter((r:any)=>r.application_id===a.id).length===0?<p className="mt-2 text-xs text-stone-500">There are no requests for additional information.</p>:<div className="mt-3 space-y-3">{informationRequests.filter((r:any)=>r.application_id===a.id).map((r:any)=><div key={r.id} className="rounded-lg bg-stone-50 p-3"><div className="flex flex-wrap justify-between gap-2"><p className="text-sm font-medium text-stone-800">{r.request_text}</p><span className={pill(r.request_status)}>{r.request_status.replaceAll("_"," ")}</span></div><p className="mt-1 text-xs text-stone-500">Received {dateLabel(r.requested_at)}{r.due_date?" · Requested by "+r.due_date:""}</p>{r.response_text?<p className="mt-2 whitespace-pre-wrap rounded-md bg-white p-3 text-sm text-stone-700">Your response: {r.response_text}</p>:null}{r.request_status==="open"?<form action={respondToLandInformationRequest} className="mt-3 space-y-2"><input type="hidden" name="requestId" value={r.id}/><label className={label}>Your response</label><textarea name="responseText" required minLength={2} maxLength={4000} rows={3} className={field} placeholder="Provide the information requested above"/><button className="rounded-lg bg-forest-950 px-3 py-2 text-xs font-semibold text-white">Submit response</button></form>:null}</div>)}</div>}</section>
 <section className="mt-4 rounded-lg border border-stone-200 p-3"><h4 className="text-sm font-semibold text-forest-950">Supporting documents</h4><p className="mt-1 text-xs text-stone-500">PDF, JPG or PNG. Maximum 10 MB per file. Files are private and only visible to you and authorised officials.</p>{documents.filter((d:any)=>d.application_id===a.id).map((d:any)=><div key={d.id} className="mt-2 rounded-lg bg-stone-50 p-3"><div className="flex flex-wrap justify-between gap-2"><p className="text-sm font-medium text-stone-800">{d.original_file_name}</p><span className={pill(d.document_status)}>{d.document_status.replaceAll("_"," ")}</span></div><p className="mt-1 text-xs text-stone-500">{d.document_category.replaceAll("_"," ")} · {(d.size_bytes/1024/1024).toFixed(2)} MB</p>{signedDocumentUrls[d.id]?<a href={signedDocumentUrls[d.id]} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-semibold text-forest-800 underline">Open secure file</a>:<p className="mt-1 text-xs text-stone-500">File is not currently available.</p>}{d.public_review_note?<p className="mt-2 text-xs text-stone-700">Official feedback: {d.public_review_note}</p>:null}</div>)}<form action={uploadLandApplicationDocument} encType="multipart/form-data" className="mt-3 grid gap-2 sm:grid-cols-2"><input type="hidden" name="applicationId" value={a.id}/><div><label className={label}>Document type</label><select name="documentCategory" className={field}><option value="supporting_evidence">Supporting evidence</option><option value="residence">Residence evidence</option><option value="site_plan">Site plan</option><option value="consent">Consent</option><option value="identity_support">Identity support</option><option value="proof_of_payment">Proof of payment</option><option value="other">Other</option></select></div><div><label className={label}>Related information request (optional)</label><select name="requestId" className={field}><option value="">General application evidence</option>{informationRequests.filter((r:any)=>r.application_id===a.id&&r.request_status==="open").map((r:any)=><option key={r.id} value={r.id}>{r.request_text.slice(0,90)}</option>)}</select></div><div className="sm:col-span-2"><label className={label}>Choose file</label><input type="file" name="document" required accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" className={field}/></div><button className={button+" sm:col-span-2"}>Upload document securely</button></form></section>{a.rejection_reason?<p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">Decision reason: {a.rejection_reason}</p>:null}{history.length?<details className="mt-3"><summary className="cursor-pointer text-xs font-semibold text-forest-800">Application timeline ({history.length})</summary><ol className="mt-2 space-y-2">{history.map(e=><li key={e.id} className="text-xs text-stone-600">{dateLabel(e.occurred_at)} · {e.event_type.replaceAll("_"," ")}{e.public_note?" · "+e.public_note:""}</li>)}</ol></details>:null}</article>})}</div>}</div>
   </section>})}
   <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950"><strong>Please note:</strong> An allocation or Permission to Occupy record is an administrative record of the traditional authority. It is not a deed of transfer or proof of registered title. Transfer, renewal, change-of-use, guardian-assisted and appeal workflows are not yet enabled for online submission.</div>
  </div>
 </main>;
}
