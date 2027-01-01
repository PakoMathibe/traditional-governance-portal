import "server-only";
import {createClient} from "@/lib/supabase/server";
async function all<T>(fetch:(a:number,b:number)=>PromiseLike<{data:T[]|null;error:unknown}>):Promise<T[]>{
 const rows:T[]=[];for(let i=0;i<100000;i+=500){const {data,error}=await fetch(i,i+499);if(error||!data)throw new Error("Report unavailable");rows.push(...data);if(data.length<500)return rows;}throw new Error("Report too large");
}
export async function distributionReport(authority:string,edition:string){
 const db=(await createClient()).schema("makgotla");
 const {data:pub,error}=await db.from("governance_meeting_pack_publications").select("id,meeting_title,publication_number,published_at").eq("authority_id",authority).eq("id",edition).maybeSingle();
 if(error)throw new Error("Report unavailable");if(!pub)return null;
 const [rec,events,docs]=await Promise.all([
 all<{person_id:string}>((a,b)=>db.from("governance_meeting_pack_publication_recipients").select("person_id").eq("authority_id",authority).eq("publication_id",edition).order("person_id").range(a,b)),
 all<{person_id:string;event_type:string;publication_document_id:string|null;created_at:string}>((a,b)=>db.from("governance_meeting_pack_acknowledgement_events").select("person_id,event_type,publication_document_id,created_at").eq("authority_id",authority).eq("publication_id",edition).order("created_at").order("person_id").range(a,b)),
 all<{id:string}>((a,b)=>db.from("governance_meeting_pack_publication_documents").select("id").eq("authority_id",authority).eq("publication_id",edition).eq("acknowledgement_required",true).order("id").range(a,b))
 ]);
 const required=new Set(docs.map(d=>d.id)),byPerson=new Map<string,typeof events>();
 for(const e of events){const list=byPerson.get(e.person_id)??[];list.push(e);byPerson.set(e.person_id,list);}
 const rows=[...new Set(rec.map(r=>r.person_id))].map(person=>{
 const own=byPerson.get(person)??[];
 const latest=(type:string)=>own.filter(e=>e.event_type===type).map(e=>e.created_at).sort().at(-1)??null;
 const papers=new Set(own.filter(e=>e.event_type==="document_acknowledged"&&e.publication_document_id&&required.has(e.publication_document_id)).map(e=>e.publication_document_id)).size;
 const receipt=latest("receipt_acknowledged"),opened=latest("pack_opened");
 return {person,receipt,opened,papers,complete:!!receipt&&papers===required.size};
 });
 return {pub,rows,required:required.size};
}
export const reportDate=(s:string|null)=>s?new Date(s).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg",dateStyle:"medium",timeStyle:"short"}):"";
export function csvCell(value:unknown){let s=String(value??"");if(/^[\s]*[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';}
