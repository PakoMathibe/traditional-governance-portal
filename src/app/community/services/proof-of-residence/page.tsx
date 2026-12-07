import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { submitProofOfResidence } from "@/app/official/services/proof-of-residence/actions";

type LinkRow={authority_id:string;person_id:string};
type Person={id:string;authority_id:string;legal_first_name:string;legal_surname:string;date_of_birth:string|null;person_status:string};
type CommunityMembership={authority_id:string;person_id:string;membership_status:string;starts_at:string|null;ends_at:string|null};
type HouseholdMembership={id:string;authority_id:string;person_id:string;household_id:string;membership_status:string;starts_at:string|null;ends_at:string|null};
type Household={id:string;authority_id:string;household_name:string|null;household_code:string|null;village_or_area:string|null;address_line_1:string|null};
type Authority={id:string;name:string};
type Application={id:string;authority_id:string;applicant_person_id:string;application_number:string;status:string;submitted_at:string;purpose:string;village_or_area:string;residence_address_line_1:string;review_notes:string|null;rejection_reason:string|null;certificate_number:string|null;issued_at:string|null};
type Event={id:string;application_id:string;event_type:string;new_status:string;event_note:string|null;occurred_at:string};
const input="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-800 outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10";
const label="mb-1.5 block text-sm font-medium text-stone-700";
const statusClass=(status:string)=>"inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize "+(status==="issued"?"bg-emerald-50 text-emerald-800":status==="rejected"?"bg-red-50 text-red-800":status==="approved"?"bg-blue-50 text-blue-800":"bg-stone-100 text-stone-700");
const messages:Record<string,string>={"submitted":"Your application has been submitted. Keep the application reference for your records.","invalid":"Check the required fields and declaration before submitting.","identity-not-verified":"Your person-to-account link must be verified before applying online.","person-not-eligible":"Your person record must be active and have a recorded date of birth.","adult-applicant-required":"Online applications currently support verified adult applicants only.","active-membership-required":"An active community membership is required before applying.","invalid-household-link":"The selected household membership could not be verified for this person.","submission-failed":"The application could not be submitted. Please refresh and try again."};
function dateLabel(value:string){return new Date(value).toLocaleDateString("en-ZA",{timeZone:"Africa/Johannesburg",year:"numeric",month:"short",day:"numeric"});}
export default async function CommunityProofOfResidencePage({searchParams}:{searchParams:Promise<{status?:string}>}){
 const supabase=await createClient();
 const {data:{user},error:userError}=await supabase.auth.getUser();
 if(userError||!user)redirect("/login");
 const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Johannesburg"}).format(new Date());
 const [linkResult]=await Promise.all([
  supabase.schema("makgotla").from("person_account_links").select("authority_id,person_id")
   .eq("user_id",user.id).eq("link_type","self").eq("verification_status","verified").limit(100)
 ]);
 const links=(linkResult.data??[]) as LinkRow[];
 const authorityIds=[...new Set(links.map(x=>x.authority_id))],personIds=[...new Set(links.map(x=>x.person_id))];
 let people:Person[]=[],memberships:CommunityMembership[]=[],householdMemberships:HouseholdMembership[]=[],households:Household[]=[],authorities:Authority[]=[],applications:Application[]=[],events:Event[]=[];
 let loadError=Boolean(linkResult.error);
 if(personIds.length){
  const [pr,mr,hmr]=await Promise.all([
   supabase.schema("makgotla").from("people").select("id,authority_id,legal_first_name,legal_surname,date_of_birth,person_status").in("id",personIds),
   supabase.schema("makgotla").from("community_memberships").select("authority_id,person_id,membership_status,starts_at,ends_at").in("person_id",personIds).eq("membership_status","active"),
   supabase.schema("makgotla").from("household_memberships").select("id,authority_id,person_id,household_id,membership_status,starts_at,ends_at").in("person_id",personIds).eq("membership_status","active")
  ]);
  people=(pr.data??[]) as Person[];memberships=(mr.data??[]) as CommunityMembership[];householdMemberships=(hmr.data??[]) as HouseholdMembership[];
  loadError=loadError||Boolean(pr.error||mr.error||hmr.error);
 }
 const eligible=links.map(link=>{
  const person=people.find(p=>p.id===link.person_id&&p.authority_id===link.authority_id);
  const membership=memberships.find(m=>m.person_id===link.person_id&&m.authority_id===link.authority_id
   &&(!m.starts_at||m.starts_at<=today)&&(!m.ends_at||m.ends_at>=today));
  const cutoffDate=new Date(today+"T00:00:00Z");cutoffDate.setUTCFullYear(cutoffDate.getUTCFullYear()-18);\n  const ageEligible=Boolean(person?.date_of_birth&&person.date_of_birth<=cutoffDate.toISOString().slice(0,10));
  return {link,person,membership,ageEligible};
 }).filter(x=>x.person?.person_status==="active"&&x.membership&&x.ageEligible);
 const usableHouseholdMemberships=householdMemberships.filter(m=>eligible.some(x=>x.link.person_id===m.person_id&&x.link.authority_id===m.authority_id)
  &&(!m.starts_at||m.starts_at<=today)&&(!m.ends_at||m.ends_at>=today));
 const householdIds=[...new Set(usableHouseholdMemberships.map(x=>x.household_id))];
 if(householdIds.length){
  const {data,error}=await supabase.schema("makgotla").from("households").select("id,authority_id,household_name,household_code,village_or_area,address_line_1").in("id",householdIds);
  households=(data??[]) as Household[];loadError=loadError||Boolean(error);
 }
 if(authorityIds.length){
  const admin=createAdminClient();
  const {data,error}=await admin.schema("makgotla").from("traditional_authorities").select("id,name").in("id",authorityIds);
  authorities=(data??[]) as Authority[];loadError=loadError||Boolean(error);
 }
 if(personIds.length){
  const {data,error}=await supabase.schema("makgotla").from("proof_of_residence_applications")
   .select("id,authority_id,applicant_person_id,application_number,status,submitted_at,purpose,village_or_area,residence_address_line_1,review_notes,rejection_reason,certificate_number,issued_at")
   .in("applicant_person_id",personIds).order("submitted_at",{ascending:false}).limit(500);
  applications=(data??[]) as Application[];loadError=loadError||Boolean(error);
 }
 const applicationIds=applications.map(a=>a.id);
 if(applicationIds.length){
  const {data,error}=await supabase.schema("makgotla").from("proof_of_residence_application_events")
   .select("id,application_id,event_type,new_status,event_note,occurred_at").in("application_id",applicationIds).order("occurred_at",{ascending:false}).limit(2000);
  events=(data??[]) as Event[];loadError=loadError||Boolean(error);
 }
 const params=await searchParams,statusMessage=params.status?messages[params.status]:undefined;
 const authorityName=(id:string)=>authorities.find(a=>a.id===id)?.name??"Traditional authority";
 const personName=(p:Person)=>`${p.legal_first_name} ${p.legal_surname}`;
 const householdName=(id:string)=>{const h=households.find(x=>x.id===id);return h?[h.household_name??h.household_code??"Household",h.village_or_area].filter(Boolean).join(" · "):"Recorded household";};
 return <main className="min-h-screen bg-[#f7f6f1]">
  <header className="border-b border-stone-200 bg-white"><div className="mx-auto max-w-5xl px-5 py-5 sm:px-8"><Link href="/" className="text-sm font-semibold text-forest-800">← Makgotla home</Link><h1 className="mt-2 text-2xl font-semibold text-forest-950">Proof of Residence</h1><p className="mt-1 text-sm text-stone-500">Submit and track a residence confirmation request with your traditional authority</p></div></header>
  <div className="mx-auto max-w-5xl space-y-7 px-5 py-8 sm:px-8">
   {statusMessage?<p role="status" className="rounded-lg border border-stone-200 bg-white px-4 py-3 text-sm">{statusMessage}</p>:null}
   {loadError?<p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">Some account or application information could not be loaded. Refresh the page before submitting.</p>:null}
   {eligible.length===0?<section className="rounded-2xl border border-stone-200 bg-white p-6"><h2 className="font-semibold text-forest-950">Your account is not yet eligible for online submission</h2><p className="mt-2 text-sm leading-6 text-stone-600">Online Proof of Residence applications require a verified link between your login and your person record, an active community membership and an adult person record with a date of birth. If you recently registered, your traditional authority may still need to verify your details.</p><Link href="/register" className="mt-4 inline-flex rounded-lg bg-forest-950 px-4 py-2.5 text-sm font-semibold text-white">Community registration</Link></section>:eligible.map(({link,person})=>{if(!person)return null;const profileHouseholds=usableHouseholdMemberships.filter(m=>m.person_id===person.id&&m.authority_id===link.authority_id);const profileApps=applications.filter(a=>a.applicant_person_id===person.id&&a.authority_id===link.authority_id);return <section key={person.id+link.authority_id} className="space-y-5 rounded-2xl border border-stone-200 bg-white p-6">
    <div><p className="text-xs font-semibold uppercase tracking-wider text-forest-700">{authorityName(link.authority_id)}</p><h2 className="mt-1 text-lg font-semibold text-forest-950">{personName(person)}</h2><p className="mt-1 text-sm text-stone-500">Applying as the verified person record linked to your account</p></div>
    <form action={submitProofOfResidence} className="grid gap-4 sm:grid-cols-2">
     <input type="hidden" name="authorityId" value={link.authority_id}/><input type="hidden" name="personId" value={person.id}/>
     <div className="sm:col-span-2"><label className={label}>Recorded household (optional)</label><select name="householdMembershipId" defaultValue="" className={input}><option value="">Do not link a household record</option>{profileHouseholds.map(m=><option key={m.id} value={m.id}>{householdName(m.household_id)}</option>)}</select><p className="mt-1 text-xs text-stone-500">Only active household memberships linked to this person are available.</p></div>
     <div><label className={label}>Residential address / stand *</label><input name="addressLine1" required minLength={2} maxLength={200} className={input} placeholder="House number, street or stand"/></div>
     <div><label className={label}>Address details</label><input name="addressLine2" maxLength={200} className={input} placeholder="Extension, section or landmark"/></div>
     <div><label className={label}>Village or area *</label><input name="villageOrArea" required minLength={2} maxLength={120} className={input}/></div>
     <div><label className={label}>Postal code</label><input name="postalCode" maxLength={12} className={input}/></div>
     <div><label className={label}>Since when have you lived here?</label><input name="residenceSince" type="date" max={today} className={input}/></div>
     <div><label className={label}>Purpose of certificate *</label><input name="purpose" required minLength={2} maxLength={250} className={input} placeholder="e.g. school admission, bank or municipal account"/></div>
     <div className="sm:col-span-2"><label className={label}>Additional information</label><textarea name="applicantNotes" rows={3} maxLength={2000} className={input}/></div>
     <div><label className={label}>Supporting evidence description</label><input name="evidenceDescription" maxLength={1000} className={input} placeholder="e.g. municipal account or lease"/></div>
     <div><label className={label}>Supporting document reference (optional)</label><input name="evidenceReference" maxLength={500} className={input} placeholder="Existing document or reference number"/></div>
     <label className="sm:col-span-2 flex items-start gap-3 rounded-lg bg-stone-50 p-3 text-sm leading-5 text-stone-700"><input type="checkbox" name="applicantDeclaration" required className="mt-1 h-4 w-4 rounded border-stone-300"/>I confirm that the residence information supplied is true and complete, and I understand that submission is not approval or proof of residence.</label>
     <div className="sm:col-span-2"><button disabled={loadError} className="rounded-lg bg-forest-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-forest-800 disabled:cursor-not-allowed disabled:opacity-50">Submit application</button></div>
    </form>
    <div className="border-t border-stone-100 pt-5"><h3 className="font-semibold text-forest-950">Your applications</h3>{profileApps.length===0?<p className="mt-2 text-sm text-stone-500">You have not submitted a Proof of Residence application for this authority.</p>:<div className="mt-3 space-y-3">{profileApps.map(app=>{const history=events.filter(e=>e.application_id===app.id);return <article key={app.id} className="rounded-xl border border-stone-200 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-semibold text-forest-950">{app.application_number}</p><p className="mt-1 text-xs text-stone-500">Submitted {dateLabel(app.submitted_at)} · {app.village_or_area}</p></div><span className={statusClass(app.status)}>{app.status.replaceAll("_"," ")}</span></div><p className="mt-2 text-sm text-stone-600">{app.purpose}</p>{app.rejection_reason?<p className="mt-2 rounded-lg bg-red-50 p-3 text-sm text-red-800">Reason: {app.rejection_reason}</p>:null}{app.status==="issued"&&app.certificate_number?<p className="mt-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">Certificate issued: <strong>{app.certificate_number}</strong>{app.issued_at?` · ${dateLabel(app.issued_at)}`:""}</p>:null}<details className="mt-3"><summary className="cursor-pointer text-xs font-semibold text-stone-600">Application history ({history.length})</summary><ol className="mt-2 space-y-2">{history.map(e=><li key={e.id} className="border-l-2 border-stone-200 pl-3"><p className="text-xs text-stone-500">{dateLabel(e.occurred_at)} · {e.event_type.replaceAll("_"," ")}</p>{e.event_note?<p className="mt-1 text-sm text-stone-600">{e.event_note}</p>:null}</li>)}</ol></details></article>})}</div>}</div>
   </section>})}
   <p className="text-xs leading-5 text-stone-500">This online service is currently for verified adult applicants. Guardian-assisted applications for minors, file uploads, payment collection and certificate PDF generation are not included in this release.</p>
  </div>
 </main>;
}
