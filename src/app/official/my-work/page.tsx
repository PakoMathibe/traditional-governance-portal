import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
import {updateMyWorkAction} from "./actions";

const field="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm";
const button="rounded-lg bg-forest-950 px-4 py-2.5 text-sm font-semibold text-white";
type Task={id:string;resolution_id:string;assigned_body_id:string;assigned_to_membership_id:string|null;title:string;description:string|null;due_date:string|null;priority:string;action_status:string;progress_percent:number;progress_note:string;current_blocker:string|null;evidence_description:string|null;evidence_reference:string|null;verified_at:string|null;bodyName?:string;resolution?:{id:string;title:string;resolution_number:string|null}};
const label="mb-1 block text-sm font-medium text-stone-700";
export default async function MyWorkPage({searchParams}:{searchParams:Promise<{status?:string}>}){
 const access=await verifyOfficialAccess();
 if(access.status==="unauthenticated")redirect("/official-access");
 if(access.status!=="authorised"||access.membership.role_code!=="governance_official")redirect("/official?error=unauthorised");
 const db=await createClient(),authority=access.membership.authority_id;
 const {data:links,error:linkError}=await db.schema("makgotla").from("person_account_links").select("person_id").eq("authority_id",authority).eq("user_id",access.user.id).eq("link_type","self").eq("verification_status","verified").limit(10);
 const personIds=[...new Set((links??[]).map(x=>x.person_id))];
 let tasks:Task[]=[];
 let loadError=Boolean(linkError);
 if(personIds.length){
  const {data:members,error:memberError}=await db.schema("makgotla").from("governance_body_memberships").select("id,body_id,person_id,body_role").eq("authority_id",authority).eq("membership_status","active").not("verified_at","is",null).in("person_id",personIds).limit(500);
  loadError ||= Boolean(memberError);
  const memberIds=(members??[]).map(x=>x.id);
  if(memberIds.length){
   const {data:rows,error}=await db.schema("makgotla").from("governance_resolution_actions").select("id,resolution_id,assigned_body_id,assigned_to_membership_id,title,description,due_date,priority,action_status,progress_percent,progress_note,current_blocker,evidence_description,evidence_reference,verified_at").eq("authority_id",authority).in("assigned_to_membership_id",memberIds).order("due_date",{ascending:true}).limit(300);
   loadError ||= Boolean(error);
   tasks=rows??[];
   const bodyIds=[...new Set(tasks.map(x=>x.assigned_body_id))];
   const resolutionIds=[...new Set(tasks.map(x=>x.resolution_id))];
   const bodies=bodyIds.length?(await db.schema("makgotla").from("governance_bodies").select("id,name").eq("authority_id",authority).in("id",bodyIds)).data??[]:[];
   const resolutions=resolutionIds.length?(await db.schema("makgotla").from("governance_resolutions").select("id,title,resolution_number").eq("authority_id",authority).in("id",resolutionIds)).data??[]:[];
   const bodyMap=new Map((bodies??[]).map(x=>[x.id,x.name]));
   const resolutionMap=new Map((resolutions??[]).map(x=>[x.id,x]));
   tasks=tasks.map(x=>({...x,bodyName:bodyMap.get(x.assigned_body_id)??"Governance body",resolution:resolutionMap.get(x.resolution_id)}));
  }
 }
 const params=await searchParams;
 const messages:Record<string,string>={updated:"Your progress update has been recorded.",invalid:"Check the progress details and try again.",notfound:"That task is no longer assigned to your verified account.",locked:"This task has already been verified and is read-only.",unavailable:"The update could not be saved. Please try again."};
 const active=tasks.filter(x=>!["completed","cancelled"].includes(x.action_status));
 const overdue=active.filter(x=>x.due_date&&x.due_date<new Date().toISOString().slice(0,10));
 return <main className="min-h-screen bg-[#f7f6f1] text-stone-800"><header className="border-b bg-white"><div className="mx-auto max-w-4xl px-5 py-5"><Link href="/official" className="text-sm font-semibold text-forest-800">← Official workspace</Link><h1 className="mt-3 text-2xl font-bold text-forest-950">My assigned work</h1><p className="mt-1 text-sm text-stone-600">Track implementation actions assigned to your verified governance appointment.</p></div></header>
 <div className="mx-auto max-w-4xl space-y-5 px-5 py-6">
 {params.status&&messages[params.status]?<p role="status" className="rounded-lg bg-white p-3 text-sm">{messages[params.status]}</p>:null}
 {loadError?<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">Some work records could not be loaded.</p>:null}
 {!personIds.length&&!loadError?<p className="rounded-xl border bg-white p-5 text-sm leading-6">Your official account does not yet have a verified self-link to a person record. An authority administrator must verify the correct person record before individual assignments can appear here.</p>:null}
 <section className="grid grid-cols-3 gap-3"><article className="rounded-xl border bg-white p-4"><p className="text-xs text-stone-500">Assigned</p><p className="mt-1 text-2xl font-semibold">{tasks.length}</p></article><article className="rounded-xl border bg-white p-4"><p className="text-xs text-stone-500">Active</p><p className="mt-1 text-2xl font-semibold">{active.length}</p></article><article className="rounded-xl border bg-white p-4"><p className="text-xs text-stone-500">Overdue</p><p className="mt-1 text-2xl font-semibold">{overdue.length}</p></article></section>
 {tasks.length===0&&personIds.length>0&&!loadError?<p className="rounded-xl border bg-white p-5 text-sm">There are no individual actions assigned to your verified governance membership.</p>:null}
 {tasks.map(t=><article key={t.id} className="space-y-3 rounded-xl border bg-white p-5"><div className="flex flex-wrap justify-between gap-2"><div><h2 className="font-semibold text-forest-950">{t.title}</h2><p className="mt-1 text-xs text-stone-500">{t.bodyName} · {t.resolution?.resolution_number??"Resolution"}: {t.resolution?.title??"Governance decision"}</p></div><span className="rounded-full bg-stone-100 px-3 py-1 text-xs capitalize">{t.action_status.replaceAll("_"," ")}</span></div>
 <p className="text-sm text-stone-600">{t.description??"No additional description."}</p><div className="flex flex-wrap gap-4 text-xs text-stone-500"><span>Due: {t.due_date??"No deadline"}</span><span>Priority: {t.priority}</span><span>Progress: {t.progress_percent}%</span></div>
 {t.current_blocker?<p className="rounded-lg bg-red-50 p-3 text-sm text-red-800">Blocker: {t.current_blocker}</p>:null}
 {t.verified_at?<p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">Completion verified. This task is read-only.</p>:<details className="rounded-lg bg-stone-50 p-4"><summary className="cursor-pointer text-sm font-semibold">Update progress</summary><form action={updateMyWorkAction} className="mt-4 grid gap-3 sm:grid-cols-2"><input type="hidden" name="actionId" value={t.id}/><div><label className={label}>Status</label><select name="actionStatus" defaultValue={t.action_status} className={field}><option value="not_started">Not started</option><option value="in_progress">In progress</option><option value="blocked">Blocked</option><option value="completed">Completed</option></select></div><div><label className={label}>Progress (%)</label><input name="progressPercent" type="number" min="0" max="100" defaultValue={t.progress_percent} className={field}/></div><div className="sm:col-span-2"><label className={label}>Update note</label><textarea name="progressNote" required minLength={2} maxLength={4000} defaultValue={t.progress_note} className={field} rows={3}/></div><div className="sm:col-span-2"><label className={label}>Blocker (required when blocked)</label><textarea name="blocker" maxLength={2000} defaultValue={t.current_blocker??""} className={field}/></div><div><label className={label}>Evidence description</label><input name="evidenceDescription" maxLength={2000} defaultValue={t.evidence_description??""} className={field}/></div><div><label className={label}>Evidence reference</label><input name="evidenceReference" maxLength={1000} defaultValue={t.evidence_reference??""} className={field}/></div><button className={button}>Submit progress update</button></form></details>}
 </article>)}
 <p className="text-xs leading-5 text-stone-500">You can update progress and record blockers or evidence. Only an authority administrator can verify completion. Verified tasks are read-only.</p></div></main>;
}
