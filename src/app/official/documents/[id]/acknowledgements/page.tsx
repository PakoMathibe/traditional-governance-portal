import {sendReminder} from "./reminder";
import Link from "next/link";
import {redirect,notFound} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
import {setRequirement} from "./actions";
export default async function Page({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{status?:string}>}){
 const a=await verifyOfficialAccess();if(a.status!=="authorised"||a.membership.role_code!=="authority_admin")redirect("/official");
 const {id}=await params;if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))notFound();
 const db=await createClient(), s=db.schema("makgotla"), authority=a.membership.authority_id;
 const {data:d,error}=await s.from("governance_documents").select("id,title,version_number,document_status").eq("id",id).eq("authority_id",authority).maybeSingle();if(error)throw new Error("Unable to load document");if(!d)notFound();
 const [req,acks,links]=await Promise.all([
 s.from("document_acknowledgement_requirements").select("mandatory").eq("document_id",id).eq("version_number",d.version_number).eq("authority_id",authority).maybeSingle(),
 s.from("document_acknowledgements").select("person_id,acknowledged_at,acknowledged_by").eq("document_id",id).eq("version_number",d.version_number).eq("authority_id",authority).limit(10000),
 s.from("person_account_links").select("person_id").eq("authority_id",authority).eq("link_type","self").eq("verification_status","verified").limit(10000)]);
 if(req.error||acks.error||links.error)throw new Error("Unable to load acknowledgement report");
 const people=[...new Set((links.data??[]).map(x=>x.person_id))], records=acks.data??[], done=new Set(records.map(x=>x.person_id)), outstanding=people.filter(p=>!done.has(p));
 const status=(await searchParams).status;
 return <main className="mx-auto max-w-3xl space-y-4 p-5"><Link className="underline" href={"/official/documents/"+id}>← Document inspection</Link><h1 className="text-2xl font-bold">Acknowledgements: {d.title}</h1><p>Version {d.version_number} · {d.document_status}</p>
 {status==="error"&&<p role="alert">Unable to complete the request. Refresh and try again.</p>}{status==="saved"&&<p role="status">Requirement updated.</p>}{status==="error"&&<p role="alert">Unable to update requirement. Check publication status and retry.</p>}
 {d.document_status==="published"&&<form action={setRequirement} className="space-y-2 rounded-xl border p-4"><input type="hidden" name="id" value={id}/><input type="hidden" name="version" value={d.version_number}/><label>Requirement <select name="mode" defaultValue={req.data?.mandatory?"mandatory":"optional"} className="rounded border p-2"><option value="optional">Optional</option><option value="mandatory">Mandatory</option></select></label><button className="block rounded bg-forest-950 px-4 py-2 text-white">Save requirement</button></form>}
 {d.document_status==="published"&&req.data?.mandatory&&<form action={sendReminder} className="rounded-xl border p-4"><input type="hidden" name="id" value={id}/><input type="hidden" name="version" value={d.version_number}/><button className="rounded bg-forest-950 px-4 py-2 text-white">Remind outstanding members</button><p className="text-sm">Sends an in-app reminder to currently verified people who have not acknowledged this version.</p></form>}
 {status==="reminded"&&<p role="status">Reminder notifications created.</p>}
 <section className="rounded-xl border p-4"><h2 className="font-semibold">Current version summary</h2><p>{records.length} acknowledgements · {people.length} currently verified people · {outstanding.length} outstanding</p><p className="text-sm">Outstanding is based on currently verified self links, not a frozen publication list. Optional documents do not require acknowledgement.</p></section>
 <section className="rounded-xl border p-4"><h2 className="font-semibold">Notification history</h2>
 {(await s.from("document_notifications").select("id,event_type,person_id,created_at,read_at").eq("document_id",id).eq("authority_id",authority).eq("version_number",d.version_number).order("created_at",{ascending:false}).limit(100)).data?.map(n=><p key={n.id} className="text-sm">{n.event_type} · {n.person_id} · {new Date(n.created_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})} SAST · {n.read_at?"Read":"Unread"}</p>)}
 <p className="text-xs">Latest 100 notifications for this version. Read status is not proof of acknowledgement.</p></section>
 <section><h2 className="font-semibold">Outstanding people</h2>{outstanding.map(p=><p key={p}>{p}</p>)}</section>
 <section><h2 className="font-semibold">Acknowledgement history</h2>{records.map(x=><p key={x.person_id}>{x.person_id} · {new Date(x.acknowledged_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})} SAST · Account {x.acknowledged_by}</p>)}</section></main>;
}