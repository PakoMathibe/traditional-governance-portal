import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { redirect } from "next/navigation";

export async function complianceReport() {
 const a=await verifyOfficialAccess();
 if(a.status!=="authorised" || a.membership.role_code!=="authority_admin") redirect("/official");
 const authority=a.membership.authority_id, db=await createClient(), s=db.schema("makgotla");
 // Read in bounded pages; fail rather than silently reporting truncated totals.
 async function collect<T>(fetchPage:(from:number,to:number)=>PromiseLike<{data:T[]|null;error:unknown}>) {
  const rows:T[]=[];
  for(let offset=0;offset<100000;offset+=500){
   const {data,error}=await fetchPage(offset,offset+499);
   if(error||!data) throw new Error("Unable to load compliance report");
   rows.push(...data); if(data.length<500)return rows;
  }
  throw new Error("Compliance report exceeds the supported size");
 }
 const [docs,links,requirements,acks]=await Promise.all([
  collect((f,t)=>s.from("governance_documents").select("id,title,reference_number,version_number").eq("authority_id",authority).eq("document_status","published").order("id").range(f,t)),
  collect((f,t)=>s.from("person_account_links").select("id,person_id").eq("authority_id",authority).eq("link_type","self").eq("verification_status","verified").order("id").range(f,t)),
  collect((f,t)=>s.from("document_acknowledgement_requirements").select("document_id,version_number,mandatory").eq("authority_id",authority).order("document_id").order("version_number").range(f,t)),
  collect((f,t)=>s.from("document_acknowledgements").select("document_id,version_number,person_id,acknowledged_at").eq("authority_id",authority).order("document_id").order("version_number").order("person_id").range(f,t))
 ]);
 const people=new Set(links.map(x=>x.person_id));
 const required=new Map(requirements.map(x=>[x.document_id+":"+x.version_number,x.mandatory]));
 const byVersion=new Map<string,Set<string>>();
 for(const x of acks){const key=x.document_id+":"+x.version_number;const set=byVersion.get(key)??new Set<string>();set.add(x.person_id);byVersion.set(key,set);}
 const rows=docs.map(d=>{
  const key=d.id+":"+d.version_number, acknowledged=byVersion.get(key)??new Set<string>();
  const completed=[...people].filter(p=>acknowledged.has(p)).length;
  return {...d,mandatory:required.get(key)??false,audience:people.size,completed,outstanding:people.size-completed,percentage:people.size?Math.round(completed*1000/people.size)/10:null};
 });
 return {rows,people:people.size,history:acks};
}
export function csvCell(value:unknown) {
 let s=String(value??""); if(/^[\s]*[=+\-@\t\r]/.test(s))s="'"+s;
 return '"'+s.replace(/"/g,'""')+'"';
}
