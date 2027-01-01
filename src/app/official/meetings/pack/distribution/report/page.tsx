import Link from "next/link";
import {redirect} from "next/navigation";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
import {distributionReport,reportDate} from "@/lib/meeting-pack-distribution-report";
export default async function Report({searchParams}:{searchParams:Promise<{edition?:string;filter?:string}>}){
 const a=await verifyOfficialAccess();if(a.status==="unauthenticated")redirect("/official-access");
 if(a.status!=="authorised"||a.membership.role_code!=="authority_admin")redirect("/official?error=unauthorised");
 const q=await searchParams;
 if(!q.edition)return <main className="p-6"><Link href="/official/meetings/pack/distribution">Select an edition in the tracker</Link></main>;
 let report:Awaited<ReturnType<typeof distributionReport>>;
 try{report=await distributionReport(a.membership.authority_id,q.edition);}catch{return <main className="p-6"><p role="alert">Report could not be loaded. Please try again.</p><Link href="/official/meetings/pack/distribution">Back to tracker</Link></main>;}
 if(!report)return <main className="p-6"><p>Edition not found.</p><Link href="/official/meetings/pack/distribution">Back to tracker</Link></main>;
 const filter=q.filter==="outstanding"?"outstanding":"all",rows=report.rows.filter(r=>filter==="all"||!r.complete),complete=report.rows.filter(r=>r.complete).length;
 const base="/official/meetings/pack/distribution/report",id=encodeURIComponent(q.edition);
 return <main className="min-h-screen bg-stone-50 p-5 text-stone-800"><div className="mx-auto max-w-5xl space-y-5">
 <nav className="flex flex-wrap gap-4 text-sm print:hidden"><Link href={"/official/meetings/pack/distribution?edition="+id}>← Distribution tracker</Link><Link href={base+"?edition="+id+"&filter=all"}>All recipients</Link><Link href={base+"?edition="+id+"&filter=outstanding"}>Outstanding only</Link><a className="font-semibold underline" href={base+"/csv?edition="+id+"&filter="+filter}>Download CSV</a><span>Use browser Print for a printable copy</span></nav>
 <header className="rounded-xl border bg-white p-5"><p className="text-xs font-semibold uppercase tracking-wide">Governance administration</p><h1 className="mt-2 text-2xl font-semibold">Distribution report</h1><p>{report.pub.meeting_title} · Edition {report.pub.publication_number}</p><p className="text-sm">Published {reportDate(report.pub.published_at)} SAST</p>
 <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{[["Invitees",report.rows.length],["Opened",report.rows.filter(r=>r.opened).length],["Complete",complete],["Outstanding",report.rows.length-complete]].map(([label,n])=><div key={label} className="rounded-lg bg-stone-50 p-3"><p className="text-xs">{label}</p><p className="text-xl font-semibold">{n}</p></div>)}</div><p className="mt-3 text-sm">{report.required} required papers per recipient. Complete means receipt and all required papers acknowledged.</p></header>
 <section className="rounded-xl border bg-white p-5"><h2 className="text-lg font-semibold">{filter==="all"?"Recipient register":"Outstanding acknowledgements"}</h2><p className="text-sm">Showing {rows.length} recipients. Opens do not prove receipt; external delivery is not measured.</p>
 <div className="overflow-x-auto"><table className="mt-3 w-full text-left text-sm"><thead><tr>{["Recipient ID","Last open (SAST)","Receipt (SAST)","Papers","Status"].map(x=><th key={x} className="border-b p-2">{x}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.person}><td className="border-b p-2 break-all">{r.person}</td><td className="border-b p-2">{reportDate(r.opened)||"Not recorded"}</td><td className="border-b p-2">{reportDate(r.receipt)||"Outstanding"}</td><td className="border-b p-2">{r.papers}/{report.required}</td><td className="border-b p-2">{r.complete?"Complete":"Outstanding"}</td></tr>)}</tbody></table></div>{rows.length===0&&<p>No matching recipients.</p>}</section></div></main>;
}
