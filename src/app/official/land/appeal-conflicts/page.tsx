import Link from "next/link";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {createClient} from "@/lib/supabase/server";
import {verifyOfficialAccess} from "@/lib/auth/official-access";

async function authorised(){
 const a=await verifyOfficialAccess();
 if(a.status!=="authorised"||a.membership.role_code!=="authority_admin")redirect("/official-access");
 return a;
}
async function save(f:FormData){
 "use server";
 await authorised();
 const db=await createClient();
 const v=String(f.get("id")??""), explanation=String(f.get("notes")??"").trim();
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)||explanation.length<10||explanation.length>2000)redirect("/official/land/appeal-conflicts?status=failed");
 const kind=String(f.get("kind")), value=String(f.get("value"));
 const result=kind==="declaration"&&["yes","no"].includes(value)
 ?await db.schema("makgotla").rpc("declare_appeal_reviewer_conflict",{v,conflict:value==="yes",explanation})
 :kind==="resolution"&&["resolved","unresolved"].includes(value)
 ?await db.schema("makgotla").rpc("resolve_appeal_witness_conflict",{v,result:value,explanation}):{error:true};
 if(result.error)redirect("/official/land/appeal-conflicts?status=failed");
 revalidatePath("/official/land/appeal-conflicts");redirect("/official/land/appeal-conflicts?status=saved");
}
type Row={hearing_id:string;invitation_id:string|null;reviewer_declared:boolean;reviewer_conflict:boolean|null;conflict_decision:string|null;decision_notes:string|null;can_resolve:boolean};
export default async function Page({searchParams}:{searchParams:Promise<{status?:string}>}){
 const a=await authorised(),db=await createClient();
 const [reg,hear,att]=await Promise.all([db.schema("makgotla").rpc("appeal_conflict_register"),db.schema("makgotla").from("succession_appeal_hearings").select("id").eq("authority_id",a.membership.authority_id).eq("reviewer_id",a.user.id).eq("status","scheduled"),db.schema("makgotla").rpc("appeal_witness_attendance_register")]);
 const rows=(reg.data??[]) as Row[], own=new Set((hear.data??[]).map(x=>x.id)), pending=new Set(((att.data??[]) as {invitation_id:string;conflict_resolution:string}[]).filter(x=>x.conflict_resolution==="pending").map(x=>x.invitation_id));
 const status=(await searchParams).status;
 return <main className="min-h-screen bg-[#f7f6f1] p-5"><div className="mx-auto max-w-4xl space-y-4"><Link href="/official/land/appeal-witnesses">← Witness management</Link><h1 className="text-2xl font-semibold">Appeal conflict management</h1><Link className="underline" href="/official/land/appeal-reviewers">Independent reviewer appointments</Link>
 <p>Reviewers must declare conflicts before adjudication. Pending witness conflicts require a separate authority administrator to decide.</p>
 {status?<p role="status">{status==="saved"?"Record saved.":"Unable to save. Check permissions and the record status."}</p>:null}
 {reg.error||hear.error||att.error?<p role="alert">Some records could not be loaded.</p>:null}
 {Array.from(new Set(rows.map(r=>r.hearing_id))).map(id=>{const group=rows.filter(r=>r.hearing_id===id), first=group[0];return <section key={id} className="space-y-3 rounded-xl bg-white p-5"><h2 className="font-semibold">Hearing {id}</h2><p>Reviewer declaration: {first.reviewer_declared?(first.reviewer_conflict?"Conflict declared — adjudication blocked":"No conflict declared"):"Required"}</p>
 {own.has(id)&&!first.reviewer_declared?<form action={save} className="space-y-2"><input type="hidden" name="kind" value="declaration"/><input type="hidden" name="id" value={id}/><label className="block">Do you have a conflict?<select name="value" className="block w-full rounded border p-2"><option value="yes">Yes</option><option value="no">No</option></select></label><textarea name="notes" required minLength={10} maxLength={2000} placeholder="Declaration and explanation" className="block w-full rounded border p-2"/><button className="rounded bg-forest-950 px-3 py-2 text-white">Submit declaration</button></form>:null}
 {group.filter(r=>r.invitation_id).map(r=><div key={r.invitation_id!} className="space-y-2 rounded border p-3"><p>Witness invitation {r.invitation_id}</p><p>Conflict decision: {r.conflict_decision??"No decision"} · {r.decision_notes}</p>
 {r.can_resolve&&!r.conflict_decision?<form action={save} className="space-y-2"><input type="hidden" name="kind" value="resolution"/><input type="hidden" name="id" value={r.invitation_id!}/><select name="value" className="block w-full rounded border p-2"><option value="unresolved">Unresolved</option><option value="resolved">Resolved</option></select><textarea name="notes" required minLength={10} maxLength={2000} placeholder="Independent decision reasons" className="block w-full rounded border p-2"/><button className="rounded bg-forest-950 px-3 py-2 text-white">Submit conflict decision</button></form>:null}</div>)}
 </section>})}</div></main>;
}
