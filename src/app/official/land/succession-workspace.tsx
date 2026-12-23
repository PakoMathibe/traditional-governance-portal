import { HearingEvidenceBundle } from "./hearing-evidence-bundle";
import { SuccessionEvidence } from "./succession-evidence";
import { addSuccessionParticipant, recordSuccessionConsent, addSuccessionVerification, scheduleSuccessionHearing, recordSuccessionHearingOutcome, resolveSuccessionIssue, recordSuccessionAttendance } from "./actions";

const field="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm";
const label="mb-1 block text-xs font-medium text-stone-600";
const button="rounded-lg bg-forest-950 px-3 py-2 text-xs font-semibold text-white hover:bg-forest-800";

type Person={id:string;legal_first_name:string;legal_surname:string;person_number:string|null};
type Request={id:string;allocation_id:string;request_status:string;claim_basis:string;proposed_person_id:string};
type Participant={id:string;change_request_id:string;person_id:string;participant_role:string;relationship_to_deceased:string|null;participation_status:string;consent_status:string;response_note:string|null;resolution_status:string;resolution_note:string|null};
type Verification={id:string;change_request_id:string;verification_type:string;outcome:string;findings:string;evidence_reference:string|null};
type Hearing={id:string;change_request_id:string;hearing_reference:string;hearing_type:string;scheduled_at:string;venue:string|null;hearing_status:string;minutes_summary:string|null;findings:string|null};

type Evidence={id:string;change_request_id:string;hearing_id:string|null;participant_id:string|null;evidence_type:string;evidence_reference:string;summary:string;review_status:string;review_note:string|null;recorded_at:string};
type FamilyResponse={participant_id:string;response:string;statement:string;submitted_at:string};
type Attendance={id:string;hearing_id:string;person_id:string;attendance_status:string;statement_summary:string|null};
export function SuccessionWorkspace({requests,people,participants,verifications,hearings,attendance,familyResponses,evidence,attachments}:{requests:Request[];people:Person[];participants:Participant[];verifications:Verification[];hearings:Hearing[];attendance:Attendance[];familyResponses:FamilyResponse[];evidence:Evidence[];attachments:{id:string;evidence_id:string;name:string;url:string|null}[]}){
 const succession=requests.filter(r=>r.request_status!=="withdrawn");
 const personLabel=(id:string)=>{const p=people.find(x=>x.id===id);return p? p.legal_first_name+" "+p.legal_surname+(p.person_number?" · "+p.person_number:""):"Person unavailable";};
 if(!succession.length)return <section className="rounded-2xl border border-stone-200 bg-white p-6"><h2 className="text-lg font-semibold text-forest-950">Succession verification and family process</h2><p className="mt-2 text-sm text-stone-500">Succession cases will appear here when a succession application is submitted.</p></section>;
 return <section className="space-y-4">
  <div><h2 className="text-lg font-semibold text-forest-950">Succession verification and family process</h2><p className="mt-1 text-sm text-stone-500">Record interested parties, family responses, verification findings and hearing outcomes. Objections, competing claimants and unresolved verification items block approval.</p></div>
  {succession.map(r=>{
   const ps=participants.filter(p=>p.change_request_id===r.id);
   const responses=familyResponses.filter(f=>ps.some(p=>p.id===f.participant_id));
   const vs=verifications.filter(v=>v.change_request_id===r.id);
   const hs=hearings.filter(h=>h.change_request_id===r.id);
   return <article key={r.id} className="rounded-2xl border border-stone-200 bg-white p-5 space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-xs font-semibold uppercase tracking-wider text-forest-700">Succession case</p><h3 className="mt-1 font-semibold text-forest-950">Proposed successor: {personLabel(r.proposed_person_id)}</h3><p className="mt-1 text-xs text-stone-500">Request {r.id}</p></div><span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold capitalize">{r.request_status.replaceAll("_"," ")}</span></div>
    <div className="rounded-xl border border-stone-200 p-4">
     <h4 className="font-semibold text-sm text-forest-950">Community-submitted family responses</h4>
     {responses.length===0?<p className="mt-2 text-xs text-stone-500">No self-service responses submitted.</p>:responses.map(f=><div key={f.participant_id} className="mt-2 rounded-lg bg-stone-50 p-3 text-sm">
      <p className="font-medium">{personLabel(ps.find(p=>p.id===f.participant_id)?.person_id??"")} · {f.response.replaceAll("_"," ")}</p>
      <p className="mt-1 whitespace-pre-wrap">{f.statement}</p>
      {f.response==="objects"?(()=>{const p=ps.find(x=>x.id===f.participant_id);return p?.resolution_status==="pending"?
       <form action={resolveSuccessionIssue} className="mt-3 space-y-2">
        <input type="hidden" name="participantId" value={p.id}/>
        <input type="hidden" name="resolutionStatus" value="resolved"/>
        <label className={label}>Documented objection outcome</label>
        <textarea name="resolutionNote" required minLength={2} maxLength={2000} rows={2} className={field} placeholder="Record the hearing outcome, reasons and supporting reference. This does not change the original objection."/>
        <button className={button}>Record resolution</button>
       </form>:<p className="mt-2 text-xs text-emerald-800">Issue {p?.resolution_status??"unavailable"} · {p?.resolution_note??"No outcome recorded"}</p>;})():null}

      <p className="mt-1 text-xs text-stone-500">{new Date(f.submitted_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})}</p>
     </div>)}
    </div>
    <div className="grid gap-4 lg:grid-cols-2">
     <div className="rounded-xl border border-stone-200 p-4">
      <h4 className="font-semibold text-sm text-forest-950">Family members and claimants ({ps.length})</h4>
      <form action={addSuccessionParticipant} className="mt-3 space-y-2">
       <input type="hidden" name="changeRequestId" value={r.id}/>
       <label className={label}>Person</label><select name="personId" required className={field}><option value="">Select person</option>{people.map(p=><option key={p.id} value={p.id}>{personLabel(p.id)}</option>)}</select>
       <div className="grid grid-cols-2 gap-2"><div><label className={label}>Role</label><select name="participantRole" className={field}><option value="family_member">Family member</option><option value="claimant">Competing claimant</option><option value="beneficiary">Beneficiary</option><option value="witness">Witness</option><option value="representative">Representative</option></select></div><div><label className={label}>Relationship</label><input name="relationshipToDeceased" maxLength={160} className={field} placeholder="e.g. eldest child"/></div></div>
       <button className={button}>Add interested person</button>
      </form>
      {ps.length===0?<p className="mt-3 text-xs text-stone-500">No interested persons recorded.</p>:<div className="mt-3 space-y-2">{ps.map(p=><div key={p.id} className="rounded-lg bg-stone-50 p-3"><div className="flex flex-wrap justify-between gap-2"><p className="text-sm font-medium">{personLabel(p.person_id)}</p><span className="text-xs capitalize text-stone-600">{p.participant_role.replaceAll("_"," ")}</span></div><p className="mt-1 text-xs text-stone-500">{p.relationship_to_deceased??"Relationship not recorded"} · {p.consent_status.replaceAll("_"," ")}</p>{p.response_note?<p className="mt-1 whitespace-pre-wrap text-xs">{p.response_note}</p>:null}
       {p.resolution_status==="pending"&&(p.participant_role==="claimant"||p.consent_status==="objects")?<form action={resolveSuccessionIssue} className="mt-2 grid gap-2 sm:grid-cols-[1fr_2fr_auto]"><input type="hidden" name="participantId" value={p.id}/><select name="resolutionStatus" className={field}><option value="resolved">Resolved by authority process</option><option value="withdrawn">Claim withdrawn</option></select><input name="resolutionNote" required minLength={2} maxLength={2000} className={field} placeholder="Record outcome, agreement or supporting reference"/><button className={button}>Close issue</button></form>:null}
       {p.resolution_status!=="pending"?<p className="mt-1 text-xs text-emerald-800">Issue {p.resolution_status}: {p.resolution_note}</p>:null}
       {p.participation_status==="invited"?<form action={recordSuccessionConsent} className="mt-2 grid gap-2 sm:grid-cols-[1fr_1.3fr_auto]"><input type="hidden" name="participantId" value={p.id}/><select name="consentStatus" className={field}><option value="consents">Consents</option><option value="objects">Objects</option><option value="no_position">No position</option><option value="not_applicable">Not applicable</option></select><input name="responseNote" maxLength={2000} className={field} placeholder="Record signed / verbal response and reference"/><button className={button}>Record response</button></form>:null}
      </div>)}</div>}
     </div>
     <div className="rounded-xl border border-stone-200 p-4">
      <h4 className="font-semibold text-sm text-forest-950">Verification register ({vs.length})</h4>
      <form action={addSuccessionVerification} className="mt-3 space-y-2"><input type="hidden" name="changeRequestId" value={r.id}/>
       <div className="grid grid-cols-2 gap-2"><div><label className={label}>Verification type</label><select name="verificationType" className={field}><option value="relationship">Relationship</option><option value="identity">Identity</option><option value="death_record">Death record</option><option value="family_structure">Family structure</option><option value="customary_process">Customary process</option><option value="allocation_record">Allocation record</option><option value="other">Other</option></select></div><div><label className={label}>Outcome</label><select name="verificationOutcome" className={field}><option value="pending">Pending</option><option value="verified">Verified</option><option value="not_verified">Not verified</option><option value="inconclusive">Inconclusive</option></select></div></div>
       <label className={label}>Findings / method *</label><textarea name="findings" required minLength={2} maxLength={4000} rows={2} className={field}/>
       <label className={label}>Evidence reference</label><input name="evidenceReference" maxLength={500} className={field}/>
       <button className={button}>Record verification</button>
      </form>
      {vs.map(v=><div key={v.id} className="mt-2 rounded-lg bg-stone-50 p-3"><p className="text-xs font-semibold capitalize">{v.verification_type.replaceAll("_"," ")} · {v.outcome.replaceAll("_"," ")}</p><p className="mt-1 whitespace-pre-wrap text-xs">{v.findings}</p>{v.evidence_reference?<p className="mt-1 text-xs text-stone-500">Ref: {v.evidence_reference}</p>:null}</div>)}
     </div>
    </div>
    <SuccessionEvidence attachments={attachments} requestId={r.id} evidence={evidence} hearings={hs} participants={ps} people={people}/>
    <div className="rounded-xl border border-stone-200 p-4">
     <h4 className="font-semibold text-sm text-forest-950">Family meetings and hearings ({hs.length})</h4>
     <form action={scheduleSuccessionHearing} className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5"><input type="hidden" name="changeRequestId" value={r.id}/><input name="hearingReference" required maxLength={80} className={field} placeholder="Hearing reference"/><select name="hearingType" className={field}><option value="succession_review">Succession review</option><option value="family_meeting">Family meeting</option><option value="objection_hearing">Objection hearing</option><option value="mediation">Mediation</option><option value="other">Other</option></select><input name="scheduledAt" type="datetime-local" required className={field}/><input name="venue" maxLength={240} className={field} placeholder="Venue / meeting link"/><button className={button}>Schedule hearing</button></form>
     {hs.map(h=><div key={h.id} className="mt-3 rounded-lg bg-stone-50 p-3"><div className="flex flex-wrap justify-between gap-2"><p className="text-sm font-semibold">{h.hearing_reference} · {h.hearing_type.replaceAll("_"," ")}</p><span className="text-xs capitalize">{h.hearing_status}</span></div><p className="mt-1 text-xs text-stone-500">{new Date(h.scheduled_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})}{h.venue?" · "+h.venue:""}</p>{h.minutes_summary?<p className="mt-2 whitespace-pre-wrap text-sm">{h.minutes_summary}</p>:null}{h.findings?<p className="mt-1 whitespace-pre-wrap text-xs">{h.findings}</p>:null}
      <HearingEvidenceBundle hearingId={h.id} evidence={evidence}/>
      <div className="mt-3 space-y-2 border-t border-stone-200 pt-3">
       <p className="text-xs font-semibold text-forest-950">Attendance and statements</p>
       {ps.map(p=>{const entry=attendance.find(a=>a.hearing_id===h.id&&a.person_id===p.person_id);return <div key={p.id} className="rounded-lg bg-white p-3">
        <p className="text-xs font-medium">{personLabel(p.person_id)}</p>
        {h.hearing_status==="scheduled"?<form action={recordSuccessionAttendance} className="mt-2 grid gap-2 sm:grid-cols-[1fr_2fr_auto]">
         <input type="hidden" name="hearingId" value={h.id}/><input type="hidden" name="personId" value={p.person_id}/>
         <select name="attendanceStatus" defaultValue={entry?.attendance_status??"invited"} className={field} aria-label="Attendance status">
          <option value="invited">Invited</option><option value="present">Present</option><option value="absent">Absent</option><option value="excused">Excused</option>
         </select><input name="statementSummary" maxLength={4000} defaultValue={entry?.statement_summary??""} className={field} placeholder="Statement summary / reference" aria-label="Statement summary"/>
         <button className={button}>Save attendance</button>
        </form>:<p className="mt-1 whitespace-pre-wrap text-xs text-stone-600">{entry?entry.attendance_status:"Not recorded"}{entry?.statement_summary?" · "+entry.statement_summary:""}</p>}
       </div>})}
      </div>
      {h.hearing_status==="scheduled"?<form action={recordSuccessionHearingOutcome} className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_2fr_auto]"><input type="hidden" name="hearingId" value={h.id}/><select name="hearingStatus" className={field}><option value="held">Held</option><option value="adjourned">Adjourned</option><option value="cancelled">Cancelled</option></select><input name="findings" maxLength={4000} className={field} placeholder="Findings"/><textarea name="minutesSummary" maxLength={5000} rows={2} className={field} placeholder="Minutes / proceedings summary"/><button className={button}>Save outcome</button></form>:null}
     </div>)}
    </div>
    <p className="text-xs leading-5 text-amber-900">Approval remains blocked if a participant objects, a competing claimant is still recorded, verification is unresolved, or a relationship verification has not been marked verified. Recording family consent does not itself determine legal entitlement.</p>
   </article>;
  })}
 </section>;
}
