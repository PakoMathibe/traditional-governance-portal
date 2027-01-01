import Link from "next/link";
import {redirect} from "next/navigation";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
import {createClient} from "@/lib/supabase/server";
import {reportDate} from "@/lib/meeting-pack-distribution-report";
import {markAssignmentRead} from "./actions";
type AssignmentNotification={id:string;authority_id:string;case_id:string;event_type:string;title:string;message:string;created_at:string;read_at:string|null};
export default async function Inbox(){
 const a=await verifyOfficialAccess();
 if(a.status==="unauthenticated")redirect("/official-access");
 if(a.status!=="authorised"||!("membership" in a))redirect("/official?error=unauthorised");
 const db=(await createClient()).schema("makgotla");
 const {data,error}=await db.rpc("my_pack_escalation_case_notifications");
 const rows=(data??[]) as AssignmentNotification[],unread=rows.filter(n=>!n.read_at).length;
 return <main className="min-h-screen bg-[#f7f6f1] p-5 text-stone-800"><div className="mx-auto max-w-4xl space-y-5">
 <Link href="/official" className="text-sm font-semibold text-forest-800">← Official workspace</Link>
 <header className="rounded-xl border bg-white p-5"><p className="text-xs font-semibold uppercase text-gold-700">Governance administration · S83</p><h1 className="mt-2 text-2xl font-semibold text-forest-950">My escalation inbox</h1><p className="mt-1 text-sm text-stone-600">Assignment and reassignment updates for your active authority appointments.</p><p className="mt-3 text-sm font-semibold">{unread} unread · {rows.length} recent notifications</p></header>
 {error?<p role="alert" className="rounded-xl border bg-white p-5">Inbox unavailable. Refresh to retry.</p>:!rows.length?<section className="rounded-xl border bg-white p-5">No case assignment notifications yet.</section>:rows.map(n=><article key={n.id} className="rounded-xl border bg-white p-5"><div className="flex flex-wrap justify-between gap-2"><h2 className="font-semibold text-forest-950">{n.title}</h2><span className="text-xs text-stone-500">{n.read_at?"Read":"Unread"}</span></div><p className="mt-2 text-sm text-stone-700">{n.message}</p><p className="mt-2 text-xs text-stone-500">{reportDate(n.created_at)} SAST · {n.event_type.replaceAll("_"," ")}</p><div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold"><Link className="text-forest-800 underline" href={"/official/meetings/pack/distribution/escalation/inbox/case?id="+n.case_id}>View assigned case →</Link>{!n.read_at&&<form action={markAssignmentRead}><input type="hidden" name="id" value={n.id}/><button className="underline">Mark as read</button></form>}</div></article>)}
 <p className="text-xs text-stone-500">Showing the latest 100 notifications. These are in-app notices, not email or SMS delivery confirmations.</p>
 </div></main>;
}