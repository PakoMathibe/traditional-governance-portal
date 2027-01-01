import {createClient} from "@/lib/supabase/server";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
import {redirect} from "next/navigation";
export const dynamic="force-dynamic";
function cell(value:unknown){let s=String(value??"");const first=s.trimStart()[0];if(first&&"=+-@".includes(first))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
export async function GET(){
 const a=await verifyOfficialAccess();if(a.status!=="authorised"||a.membership.role_code!=="authority_admin")redirect("/official");
 const authority=a.membership.authority_id,db=await createClient(),s=db.schema("makgotla");
 async function collect<T>(fn:(f:number,t:number)=>PromiseLike<{data:T[]|null;error:unknown}>){const out:T[]=[];for(let f=0;f<100000;f+=500){const {data,error}=await fn(f,f+499);if(error||!data)throw new Error("Unable to load compliance audit");out.push(...data);if(data.length<500)return out;}throw new Error("Compliance audit exceeds supported size");}
 const [snapshots,docs,audience,acks,history]=await Promise.all([
 collect((f,t)=>s.from("document_compliance_snapshots").select("document_id,version_number,captured_at").eq("authority_id",authority).order("document_id").order("version_number").range(f,t)),
 collect((f,t)=>s.from("governance_documents").select("id,title,reference_number").eq("authority_id",authority).order("id").range(f,t)),
 collect((f,t)=>s.from("document_compliance_audience").select("document_id,version_number,person_id").eq("authority_id",authority).order("document_id").order("version_number").order("person_id").range(f,t)),
 collect((f,t)=>s.from("document_acknowledgements").select("document_id,version_number,person_id,acknowledged_at").eq("authority_id",authority).order("document_id").order("version_number").order("person_id").range(f,t)),
 collect((f,t)=>s.from("document_requirement_history").select("id,document_id,version_number,mandatory,changed_by,changed_at").eq("authority_id",authority).order("changed_at",{ascending:false}).order("id",{ascending:false}).range(f,t))
 ]);
 const title=new Map(docs.map(d=>[d.id,d.title])),refs=new Map(docs.map(d=>[d.id,d.reference_number])),ack=new Set(acks.map(x=>x.document_id+":"+x.version_number+":"+x.person_id)),counts=new Map<string,{total:number;done:number}>();
 for(const x of audience){const k=x.document_id+":"+x.version_number,n=counts.get(k)??{total:0,done:0};n.total++;if(ack.has(k+":"+x.person_id))n.done++;counts.set(k,n);}
 const lines=[["Record type","Document","Reference","Version","Captured at (SAST)","Frozen audience","Acknowledged to date","Outstanding to date","Completion to date (%)","Requirement","Changed at (SAST)","Changed by"]];
 for(const x of snapshots){const k=x.document_id+":"+x.version_number,n=counts.get(k)??{total:0,done:0};lines.push(["Publication snapshot",title.get(x.document_id)??x.document_id,refs.get(x.document_id)??"",x.version_number,new Date(x.captured_at).toISOString(),n.total,n.done,n.total-n.done,n.total?Math.round(n.done*1000/n.total)/10:"","",""]);}
 for(const x of history)lines.push(["Requirement change",title.get(x.document_id)??x.document_id,refs.get(x.document_id)??"",x.version_number,"","","","","",x.mandatory?"Mandatory":"Optional",new Date(x.changed_at).toISOString(),x.changed_by??""]);
 return new Response(lines.map(row=>row.map(cell).join(",").replace(/\r?\n/g,"")).join("\r\n"),{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":"attachment; filename=governance-compliance-audit.csv","Cache-Control":"private, no-store"}});
}