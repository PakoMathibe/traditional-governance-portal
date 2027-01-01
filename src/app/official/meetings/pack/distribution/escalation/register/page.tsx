import Link from "next/link";
import {redirect} from "next/navigation";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
import {createClient} from "@/lib/supabase/server";
import {reportDate} from "@/lib/meeting-pack-distribution-report";

const statuses=["open","in_progress","resolved"] as const;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const path="/official/meetings/pack/distribution/escalation/register";
const size=25;
export default async function Register({searchParams}:{searchParams:Promise<{status?:string;assignment?:string;page?:string}>}){
 const a=await verifyOfficialAccess();
 if(a.status==="unauthenticated")redirect("/official-access");
 if(a.status!=="authorised"||a.membership.role_code!=="authority_admin")redirect("/official?error=unauthorised");
 const q=await searchParams, status=statuses.find(s=>s===q.status)??"", assignment=q.assignment==="assigned"||q.assignment==="unassigned"?q.assignment:"";
 const page=Math.max(1,Math.min(100000,Number.isSafeInteger(Number(q.page))?Number(q.page):1));
 const db=(await createClient()).schema("makgotla"), authority=a.membership.authority_id;
 const count=(s?:string)=>{let query=db.from("pack_escalation_cases").select("id",{count:"exact",head:true}).eq("authority_id",authority);if(s)query=query.eq("status",s);return query;};
 let query=db.from("pack_escalation_cases").select("id,publication_id,status,assigned_user_id,updated_at",{count:"exact"}).eq("authority_id",authority);
 if(status)query=query.eq("status",status);
 if(assignment==="assigned")query=query.not("assigned_user_id","is",null);
 if(assignment==="unassigned")query=query.is("assigned_user_id",null);
 const [rows,...counts]=await Promise.all([query.order("updated_at",{ascending:false}).order("id",{ascending:false}).range((page-1)*size,page*size-1),count(),...statuses.map(s=>count(s))]);
 const ids=(rows.data??[]).map(c=>c.publication_id);
 const pubs=ids.length?await db.from("governance_meeting_pack_publications").select("id,meeting_title,publication_number").eq("authority_id",authority).in("id",ids):{data:[],error:null};
 const names=new Map((pubs.data??[]).map(p=>[p.id,p]));
 const link=(n:number)=>{const params=new URLSearchParams();if(status)params.set("status",status);if(assignment)params.set("assignment",assignment);params.set("page",String(n));return path+"?"+params.toString();};
 const failed=!!rows.error||!!pubs.error||counts.some(c=>!!c.error);
 return <main className="min-h-screen bg-[#f7f6f1] text-stone-800"><header className="border-b bg-white"><div className="mx-auto max-w-5xl px-5 py-6"><Link href="/official/meetings/pack/distribution" className="text-sm font-semibold text-forest-800">← Distribution tracker</Link><p className="mt-4 text-xs font-semibold uppercase tracking-wide text-gold-700">Governance administration · S81</p><h1 className="text-2xl font-semibold text-forest-950">Escalation case register</h1><p className="mt-1 text-sm text-stone-600">Authority-wide case status and assignment overview.</p></div></header>
 <div className="mx-auto max-w-5xl space-y-5 px-5 py-6">
 {failed&&<p role="alert" className="rounded-xl border bg-white p-4 text-rose-800">Some register data could not be loaded. Refresh before relying on these figures.</p>}
 <Link href={path+"/inbox"} className="mr-4 inline-block text-sm font-semibold text-forest-800 underline">My assignment inbox →</Link>
 <Link href={path+"/workload"} className="inline-block text-sm font-semibold text-forest-800 underline">Official workload →</Link>
 <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Authority case totals">{["All cases","Open","In progress","Resolved"].map((label,i)=><div key={label} className="rounded-xl border bg-white p-4"><p className="text-sm text-stone-600">{label}</p><p className="mt-1 text-2xl font-semibold text-forest-950">{counts[i].error?"—":counts[i].count??0}</p></div>)}</section>
 <form method="get" className="rounded-xl border bg-white p-5"><h2 className="font-semibold text-forest-950">Filter register</h2><div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="text-sm">Status<select name="status" defaultValue={status} className="mt-1 block w-full rounded-lg border bg-white p-2"><option value="">All statuses</option>{statuses.map(s=><option key={s} value={s}>{s.replaceAll("_"," ")}</option>)}</select></label><label className="text-sm">Assignment<select name="assignment" defaultValue={assignment} className="mt-1 block w-full rounded-lg border bg-white p-2"><option value="">All assignments</option><option value="assigned">Assigned</option><option value="unassigned">Unassigned</option></select></label></div><button className="mt-3 rounded-lg bg-forest-950 px-4 py-2 text-sm font-semibold text-white">Apply filters</button> <Link href={path} className="ml-2 text-sm underline">Clear</Link></form>
 <section className="rounded-xl border bg-white p-5"><h2 className="text-lg font-semibold text-forest-950">Cases</h2><p className="text-sm text-stone-600">{rows.error?"Unavailable":`${rows.count??0} matching cases · Page ${page}`}</p>
 {!rows.error&&!rows.data?.length&&<p className="mt-4">No cases on this page.</p>}
 {rows.data?.map(c=>{const pub=names.get(c.publication_id);return <article key={c.id} className="mt-3 rounded-lg border p-4"><div className="flex flex-wrap items-start justify-between gap-2"><h3 className="font-semibold text-forest-950">{pub?pub.meeting_title+" · Edition "+pub.publication_number:"Publication "+c.publication_id}</h3><span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold">{c.status.replaceAll("_"," ")}</span></div><p className="mt-2 break-all text-sm text-stone-600">{c.assigned_user_id?"Assignee: "+c.assigned_user_id:"Unassigned"}</p><p className="mt-1 text-xs text-stone-600">Updated {reportDate(c.updated_at)} SAST</p>{uuid.test(c.publication_id)&&<Link className="mt-3 inline-block text-sm font-semibold text-forest-800 underline" href={"/official/meetings/pack/distribution/escalation/case?edition="+c.publication_id}>View case →</Link>}</article>})}
 <nav aria-label="Register pagination" className="mt-4 flex gap-4 text-sm">{page>1&&<Link href={link(page-1)} className="underline">Previous</Link>}{!rows.error&&page*size<(rows.count??0)&&<Link href={link(page+1)} className="underline">Next</Link>}</nav></section>
 </div></main>;
}
