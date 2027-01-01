import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
export const dynamic="force-dynamic";
export default async function Snapshots(){
 const a=await verifyOfficialAccess(); if(a.status!=="authorised"||a.membership.role_code!=="authority_admin")redirect("/official");
 const authority=a.membership.authority_id,db=await createClient(),s=db.schema("makgotla");
 async function collect<T>(fn:(f:number,t:number)=>PromiseLike<{data:T[]|null;error:unknown}>){const out:T[]=[];for(let f=0;f<100000;f+=500){const {data,error}=await fn(f,f+499);if(error||!data)throw new Error("Unable to load snapshot report");out.push(...data);if(data.length<500)return out;}throw new Error("Snapshot report exceeds supported size");}
 const [snapshots,docs,audience,acks,history]=await Promise.all([
 collect((f,t)=>s.from("document_compliance_snapshots").select("document_id,version_number,captured_at").eq("authority_id",authority).order("document_id").order("version_number").range(f,t)),
 collect((f,t)=>s.from("governance_documents").select("id,title,reference_number").eq("authority_id",authority).order("id").range(f,t)),
 collect((f,t)=>s.from("document_compliance_audience").select("document_id,version_number,person_id").eq("authority_id",authority).order("document_id").order("version_number").order("person_id").range(f,t)),
 collect((f,t)=>s.from("document_acknowledgements").select("document_id,version_number,person_id,acknowledged_at").eq("authority_id",authority).order("document_id").order("version_number").order("person_id").range(f,t)),
 collect((f,t)=>s.from("document_requirement_history").select("id,document_id,version_number,mandatory,changed_by,changed_at").eq("authority_id",authority).order("changed_at",{ascending:false}).order("id",{ascending:false}).range(f,t))
 ]);
 const names=new Map(docs.map(d=>[d.id,d.title])),ack=new Set(acks.map(x=>x.document_id+":"+x.version_number+":"+x.person_id)),counts=new Map<string,{total:number;done:number}>();
 for(const x of audience){const k=x.document_id+":"+x.version_number,n=counts.get(k)??{total:0,done:0};n.total++;if(ack.has(k+":"+x.person_id))n.done++;counts.set(k,n);}
 return <main className="mx-auto max-w-5xl space-y-5 p-5"><Link href="/official/compliance" className="underline">← Live compliance report</Link>
 <h1 className="text-2xl font-bold">Publication audience snapshots</h1>
 <p>Audience membership is frozen at first publication of each version. Completion below is measured against that frozen audience using acknowledgements recorded up to now; it is not a reconstruction of publication-day completion.</p>
 <p><a className="underline" href="/official/compliance/snapshots/export">Download compliance audit (CSV)</a></p>
 {!snapshots.length&&<p>No publication snapshots yet. Versions published before snapshot tracking began are not backfilled.</p>}
 {snapshots.map(x=>{const n=counts.get(x.document_id+":"+x.version_number)??{total:0,done:0};return <article key={x.document_id+":"+x.version_number} className="rounded-xl border p-4"><h2 className="font-semibold">{names.get(x.document_id)??x.document_id} · Version {x.version_number}</h2><p>Captured {new Date(x.captured_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})} SAST</p><p>{n.done} of {n.total} captured people acknowledged · {n.total?Math.round(n.done*1000/n.total)/10+"%":"N/A"}</p><p>{n.total-n.done} outstanding in captured audience</p></article>})}
 <section className="space-y-2"><h2 className="text-lg font-semibold">Requirement change history</h2><p className="text-sm">All changes captured since requirement-history tracking began. Earlier changes cannot be reconstructed.</p>
 {history.map(x=><p key={x.id} className="rounded border p-3 text-sm">{names.get(x.document_id)??x.document_id} · v{x.version_number} · {x.mandatory?"Mandatory":"Optional"} · {new Date(x.changed_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})} SAST · {x.changed_by??"System"}</p>)}</section></main>;
}