import Link from "next/link";
import {redirect} from "next/navigation";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
import {createClient} from "@/lib/supabase/server";
import {reportDate} from "@/lib/meeting-pack-distribution-report";
export default async function AssignedCase({searchParams}:{searchParams:Promise<{id?:string}>}){
 const a=await verifyOfficialAccess();
 if(a.status==="unauthenticated")redirect("/official-access");
 if(a.status!=="authorised"||!("membership" in a))redirect("/official?error=unauthorised");
 const id=(await searchParams).id??"";
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))redirect("/official/meetings/pack/distribution/escalation/inbox");
 const db=(await createClient()).schema("makgotla");
 const {data,error}=await db.rpc("my_assigned_pack_escalation_case_by_id",{p_case:id}),c=data?.[0];
 if(error||!c)return <main className="min-h-screen bg-[#f7f6f1] p-5"><div className="mx-auto max-w-3xl rounded-xl border bg-white p-5"><Link href="/official/meetings/pack/distribution/escalation/inbox">← My inbox</Link><p className="mt-4">This case is no longer assigned to your active official account, or is unavailable.</p></div></main>;
 const history=await db.rpc("my_assigned_pack_escalation_case_events",{p_case:c.case_id});
 return <main className="min-h-screen bg-[#f7f6f1] p-5 text-stone-800"><div className="mx-auto max-w-3xl space-y-5"><Link href="/official/meetings/pack/distribution/escalation/inbox" className="text-sm font-semibold text-forest-800">← My escalation inbox</Link>
 <header className="rounded-xl border bg-white p-5"><p className="text-xs font-semibold uppercase text-gold-700">Assigned case</p><h1 className="mt-2 text-2xl font-semibold text-forest-950">{c.meeting_title} · Edition {c.publication_number}</h1><p className="mt-2 font-semibold">{c.status.replaceAll("_"," ")}</p><p className="mt-1 text-xs text-stone-500">Updated {reportDate(c.updated_at)} SAST</p></header>
 <section className="rounded-xl border bg-white p-5"><h2 className="font-semibold">Case information</h2><p className="mt-2 text-sm">You are assigned to this escalation case. Contact your authority administrator if the assignment is incorrect or needs to change.</p>{c.resolution&&<p className="mt-3 whitespace-pre-wrap text-sm">Resolution: {c.resolution}</p>}</section>
 <section className="rounded-xl border bg-white p-5"><h2 className="font-semibold">Activity history</h2>{history.error?<p role="alert" className="mt-3 text-sm">Activity history unavailable.</p>:!history.data?.length?<p className="mt-3 text-sm">No activity recorded.</p>:history.data.map((e:{id:string;status:string;note:string;created_at:string;actor_name:string;assignee_name:string})=><article key={e.id} className="mt-3 rounded-lg border p-3"><p className="font-semibold text-sm">{e.status.replaceAll("_"," ")} · {reportDate(e.created_at)} SAST</p><p className="mt-2 whitespace-pre-wrap text-sm">{e.note}</p><p className="mt-2 text-xs text-stone-500">Recorded by {e.actor_name} · Assignee: {e.assignee_name}</p></article>)}</section>
 </div></main>;
}