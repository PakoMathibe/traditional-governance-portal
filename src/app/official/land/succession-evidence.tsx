import { uploadSuccessionAttachment } from "./succession-attachments";
import { addSuccessionEvidence, reviewSuccessionEvidence } from "./actions";
type Evidence={id:string;change_request_id:string;hearing_id:string|null;participant_id:string|null;evidence_type:string;evidence_reference:string;summary:string;review_status:string;review_note:string|null;recorded_at:string};
type Hearing={id:string;hearing_reference:string};
type Participant={id:string;person_id:string};
type Person={id:string;legal_first_name:string;legal_surname:string};
const field="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm";
const button="rounded-lg bg-forest-950 px-3 py-2 text-xs font-semibold text-white";
export function SuccessionEvidence({requestId,evidence,hearings,participants,people,attachments}:{requestId:string;evidence:Evidence[];hearings:Hearing[];participants:Participant[];people:Person[];attachments:{id:string;evidence_id:string;name:string;url:string|null}[]}) {
 const name=(id:string)=>{const p=people.find(x=>x.id===id);return p?p.legal_first_name+" "+p.legal_surname:"Person unavailable";};
 const rows=evidence.filter(e=>e.change_request_id===requestId);
 return <section className="rounded-xl border border-stone-200 p-4 space-y-3">
 <h4 className="font-semibold text-sm text-forest-950">Witness evidence register ({rows.length})</h4>
 <p className="text-xs text-stone-600">Record a reference to evidence held by the authority. Do not include sensitive document contents in the reference.</p>
 <form action={addSuccessionEvidence} className="grid gap-2 sm:grid-cols-2">
 <input type="hidden" name="changeRequestId" value={requestId}/>
 <label className="text-xs">Evidence type<select name="evidenceType" className={field}><option value="witness_statement">Witness statement</option><option value="document_reference">Document reference</option><option value="oral_evidence">Oral evidence</option><option value="other">Other</option></select></label>
 <label className="text-xs">Hearing (optional)<select name="hearingId" className={field}><option value="">No hearing</option>{hearings.map(h=><option key={h.id} value={h.id}>{h.hearing_reference}</option>)}</select></label>
 <label className="text-xs">Interested person (optional)<select name="participantId" className={field}><option value="">Not specified</option>{participants.map(p=><option key={p.id} value={p.id}>{name(p.person_id)}</option>)}</select></label>
 <label className="text-xs">Evidence reference<input name="evidenceReference" required minLength={2} maxLength={500} className={field}/></label>
 <label className="text-xs sm:col-span-2">Summary<textarea name="summary" required minLength={2} maxLength={4000} rows={2} className={field}/></label>
 <button className={button}>Register evidence</button>
 </form>
 {rows.map(e=><article key={e.id} className="rounded-lg bg-stone-50 p-3 text-sm space-y-2">
 <p className="font-semibold capitalize">{e.evidence_type.replaceAll("_"," ")} · {e.review_status.replaceAll("_"," ")}</p>
 <p>Reference: {e.evidence_reference}</p><p className="whitespace-pre-wrap">{e.summary}</p>
 {e.hearing_id?<p className="text-xs">Hearing: {hearings.find(h=>h.id===e.hearing_id)?.hearing_reference??"Unavailable"}</p>:null}
 {e.participant_id?<p className="text-xs">Person: {name(participants.find(p=>p.id===e.participant_id)?.person_id??"")}</p>:null}
 {attachments.filter(a=>a.evidence_id===e.id).map(a=><p key={a.id} className="text-xs">{a.url?<a href={a.url} target="_blank" rel="noreferrer" className="font-semibold underline">{a.name}</a>:a.name+" (unavailable)"}</p>)}
 {e.review_status==="pending"?<form action={uploadSuccessionAttachment} className="flex flex-wrap items-center gap-2"><input type="hidden" name="evidenceId" value={e.id}/><input type="file" name="file" required accept="application/pdf,image/jpeg,image/png" className="text-xs"/><button className={button}>Attach file</button><p className="w-full text-xs text-stone-500">PDF, JPEG or PNG; maximum 900 KB.</p></form>:null}
 {e.review_status==="pending"?<form action={reviewSuccessionEvidence} className="grid gap-2 sm:grid-cols-[1fr_2fr_auto]">
 <input type="hidden" name="evidenceId" value={e.id}/>
 <select name="reviewStatus" className={field} aria-label="Review outcome"><option value="verified">Verified</option><option value="inconclusive">Inconclusive</option><option value="not_verified">Not verified</option></select>
 <input name="reviewNote" required minLength={2} maxLength={2000} className={field} placeholder="Review reasons" aria-label="Review reasons"/>
 <button className={button}>Save review</button></form>:<p className="text-xs whitespace-pre-wrap">Review: {e.review_note}</p>}
 </article>)}
 </section>;
}
