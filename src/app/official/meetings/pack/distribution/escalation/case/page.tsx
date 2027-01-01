import Link from "next/link";
import {redirect} from "next/navigation";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
import {createClient} from "@/lib/supabase/server";
import {reportDate} from "@/lib/meeting-pack-distribution-report";
import {saveCase} from "./actions";
export default async function Cases({searchParams}:{searchParams:Promise<{edition?:string;status?:string}>}){
 const a=await verifyOfficialAccess();
 if(a.status==="unauthenticated")redirect("/official-access");
 if(a.status!=="authorised"||a.membership.role_code!=="authority_admin")redirect("/official?error=unauthorised");
 const q=await searchParams,id=q.edition??"";
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))redirect("/official/meetings/pack/distribution");
 const db=(await createClient()).schema("makgotla"),authority=a.membership.authority_id;
 const [pub,cases]=await Promise.all([
 db.from("governance_meeting_pack_publications").select("meeting_title,publication_number").eq("authority_id",authority).eq("id",id).maybeSingle(),
 db.from("pack_escalation_cases").select("*").eq("authority_id",authority).eq("publication_id",id).maybeSingle()
 ]);
 if(pub.error||cases.error||!pub.data)return <main className="p-6">Case unavailable. Refresh and try again.</main>;
 const c=cases.data;
 const officials=await db.rpc("pack_case_official_workload",{p_authority:authority});
 const people=officials.data??[];
 const person=(id:string)=>people.find((u:{user_id:string})=>u.user_id===id)?.display_name??"Former or unavailable official";
 const events=c?await db.from("pack_escalation_case_events").select("*").eq("authority_id",authority).eq("case_id",c.id).order("created_at",{ascending:false}).order("id",{ascending:false}).limit(100):{data:[],error:null};
 return <main className="min-h-screen bg-[#f7f6f1] p-5 text-stone-800"><div className="mx-auto max-w-4xl space-y-5">
 <div className="flex flex-wrap gap-4"><Link href={"/official/meetings/pack/distribution/escalation?edition="+id}>← Escalation management</Link><Link href="/official/meetings/pack/distribution/escalation/inbox" className="font-semibold underline">My assignment inbox →</Link></div>
 <header className="rounded-xl border bg-white p-5"><p className="text-xs font-semibold uppercase text-forest-800">Governance administration · S82</p><h1 className="text-2xl font-semibold text-forest-950">Escalation case</h1><p>{pub.data.meeting_title} · Edition {pub.data.publication_number}</p><p className="mt-2 font-semibold">{c?c.status.replaceAll("_"," "):"No case opened"}</p></header>
 {q.status&&<p role="status">{q.status==="ok"?"Case saved.":"Could not save. Check details and refresh before retrying."}</p>}
 <section className="rounded-xl border bg-white p-5"><h2 className="text-lg font-semibold">Case management</h2><p className="mt-1 text-sm">Assign an active authority official and record progress. Resolving a case does not mark acknowledgements complete.</p>
 {officials.error&&<p role="alert">Official list unavailable. Refresh before updating.</p>}
 {c?.status!=="resolved"&&!officials.error&&<form action={saveCase} className="mt-4 grid gap-3">
 <input type="hidden" name="edition" value={id}/><input type="hidden" name="expected" value={c?.updated_at??""}/>
 <label className="text-sm font-semibold">Status<select name="status" defaultValue={c?.status??"open"} className="mt-1 block w-full rounded-lg border p-2"><option value="open">Open</option>{c&&<><option value="in_progress">In progress</option><option value="resolved">Resolved</option></>}</select></label>
 <label className="text-sm font-semibold">Assignee (optional)<select name="assignee" defaultValue={c?.assigned_user_id??""} disabled={!!officials.error} className="mt-1 block w-full rounded-lg border bg-white p-2"><option value="">Unassigned</option>{c?.assigned_user_id&&!people.some((u:{user_id:string})=>u.user_id===c.assigned_user_id)&&<option value={c.assigned_user_id}>Former or unavailable official</option>}{people.map((u:{user_id:string;display_name:string;open_cases:number;in_progress_cases:number})=><option key={u.user_id} value={u.user_id}>{u.display_name} · {u.open_cases+u.in_progress_cases} active cases</option>)}</select></label>
 <label className="text-sm font-semibold">Activity note / resolution outcome<textarea name="note" required maxLength={4000} className="mt-1 block w-full rounded-lg border p-2" rows={4}/></label>
 <button className="rounded-lg bg-forest-950 px-4 py-2 text-white">{c?"Save case update":"Open case"}</button>
 </form>}{c?.resolution&&<p className="mt-3">Resolution: {c.resolution}</p>}</section>
 <section className="rounded-xl border bg-white p-5"><h2 className="text-lg font-semibold">Activity history</h2><p className="text-sm">Latest 100 updates.</p>
 {events.error?<p role="alert">History unavailable.</p>:!events.data?.length?<p>No activity recorded.</p>:events.data.map(e=><article key={e.id} className="mt-3 rounded-lg border p-3"><p className="font-semibold">{e.status.replaceAll("_"," ")} · {reportDate(e.created_at)} SAST</p><p className="whitespace-pre-wrap">{e.note}</p><p className="text-xs">Actor: {e.actor_id}{e.assigned_user_id?" · Assignee: "+person(e.assigned_user_id):""}</p></article>)}</section>
 </div></main>;
}