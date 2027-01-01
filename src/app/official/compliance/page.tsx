import Link from "next/link";
import { complianceReport } from "./report";
export const dynamic="force-dynamic";
export default async function Compliance(){
 const {rows,people,history}=await complianceReport();
 const mandatory=rows.filter(x=>x.mandatory), required=mandatory.reduce((n,x)=>n+x.audience,0), completed=mandatory.reduce((n,x)=>n+x.completed,0);
 const current=new Set(rows.map(x=>x.id+":"+x.version_number));
 const older=history.filter(x=>!current.has(x.document_id+":"+x.version_number));
 return <main className="mx-auto max-w-5xl space-y-5 p-5 text-stone-800">
 <Link href="/official" className="underline">← Official workspace</Link>
 <h1 className="text-2xl font-bold">Document compliance reporting</h1>
 <p>Current published versions, measured against currently verified self-linked people. This is a live view, not a frozen publication audience.</p>
 <div className="grid gap-3 sm:grid-cols-3">{[["Mandatory documents",mandatory.length],["Verified people",people],["Mandatory completion",required?Math.round(completed*1000/required)/10+"%":"N/A"]].map(([label,value])=><section key={label} className="rounded-xl border p-4"><p className="text-sm">{label}</p><p className="text-2xl font-bold">{value}</p></section>)}</div>
 <p><Link className="underline" href="/official/compliance/snapshots">Publication snapshots and requirement history</Link></p>
 <p><a className="underline" href="/official/compliance/export">Download current report (CSV)</a></p>
 <section className="space-y-3"><h2 className="text-lg font-semibold">Published documents</h2>
 {rows.length===0&&<p>No published documents.</p>}
 {rows.map(d=><article key={d.id} className="rounded-xl border p-4"><h3 className="font-semibold"><Link className="underline" href={"/official/documents/"+d.id+"/acknowledgements"}>{d.title}</Link></h3>
 <p>Version {d.version_number} · {d.mandatory?"Mandatory":"Optional"}{d.reference_number?" · "+d.reference_number:""}</p>
 <p>{d.completed} of {d.audience} currently verified people acknowledged · {d.percentage===null?"N/A":d.percentage+"%"}</p>
 {d.mandatory&&<p>{d.outstanding} outstanding</p>}</article>)}</section>
 <section className="rounded-xl border p-4"><h2 className="font-semibold">Historical acknowledgements</h2><p>{older.length} acknowledgement records outside the current published versions.</p><p className="text-sm">Historical audience sizes were not captured; historical compliance percentages cannot be calculated reliably. Unit-level breakdowns are not yet available.</p></section>
 </main>;
}
