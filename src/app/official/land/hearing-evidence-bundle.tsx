type Evidence = {id:string;hearing_id:string|null;evidence_type:string;evidence_reference:string;summary:string;review_status:string;review_note:string|null};

export function HearingEvidenceBundle({hearingId,evidence}:{hearingId:string;evidence:Evidence[]}) {
 const items=evidence.filter(e=>e.hearing_id===hearingId);
 const pending=items.filter(e=>e.review_status==="pending").length;
 return <section className="mt-3 space-y-2 border-t border-stone-200 pt-3">
  <h5 className="text-xs font-semibold text-forest-950">Hearing evidence bundle ({items.length})</h5>
  <p className="text-xs text-stone-600">{pending} awaiting review. Only evidence explicitly linked to this hearing is included.</p>
  {items.length===0?<p className="text-xs text-stone-500">No evidence linked to this hearing.</p>:items.map(e=><article key={e.id} className="rounded-lg bg-white p-3 text-xs">
   <p className="font-semibold capitalize">{e.evidence_type.replaceAll("_"," ")} · {e.review_status.replaceAll("_"," ")}</p>
   <p className="mt-1">Reference: {e.evidence_reference}</p>
   <p className="mt-1 whitespace-pre-wrap">{e.summary}</p>
   {e.review_note?<p className="mt-1 whitespace-pre-wrap text-stone-600">Review: {e.review_note}</p>:null}
  </article>)}
 </section>;
}
