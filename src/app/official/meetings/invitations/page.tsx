import Link from "next/link";
import { redirect } from "next/navigation";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { createClient } from "@/lib/supabase/server";
import { invite } from "./actions";
export default async function Invitations({searchParams}:{searchParams:Promise<{status?:string}>}) {
 const a=await verifyOfficialAccess(); if(a.status==="unauthenticated") redirect("/official-access");
 if(a.status!=="authorised"||a.membership.role_code!=="authority_admin") redirect("/official");
 const db=await createClient(), authority=a.membership.authority_id;
 const [m,p,i]=await Promise.all([
 db.schema("makgotla").from("governance_meetings").select("id,title,starts_at,meeting_status").eq("authority_id",authority).order("starts_at",{ascending:false}).limit(200),
 db.schema("makgotla").from("people").select("id,legal_first_name,legal_surname,person_number").eq("authority_id",authority).order("legal_surname").limit(500),
 db.schema("makgotla").from("meeting_invitations").select("id,meeting_id,person_id,response,responded_at").eq("authority_id",authority).limit(1000)
 ]);
 const status=(await searchParams).status;
 const field="w-full rounded-lg border bg-white px-3 py-2 text-sm";
 return <main className="min-h-screen bg-[#f7f6f1] text-stone-800"><header className="border-b bg-white"><div className="mx-auto max-w-4xl px-5 py-5"><Link href="/official/meetings" className="text-sm font-semibold">← Meetings register</Link><h1 className="mt-3 text-2xl font-bold text-forest-950">Meeting invitations</h1><p className="text-sm">Invite people and monitor RSVP responses.</p></div></header><div className="mx-auto max-w-4xl space-y-4 px-5 py-6">
 {status&&<p role="status">{status==="saved"?"Invitation recorded.":"Invitation could not be recorded."}</p>}
 {(m.error||p.error||i.error)&&<p role="alert">Some meeting data could not be loaded.</p>}
 <form action={invite} className="space-y-3 rounded-xl border bg-white p-5"><label className="block">Meeting<select name="meeting" required className={field}><option value="">Select scheduled meeting</option>{m.data?.filter(x=>x.meeting_status==="scheduled").map(x=><option key={x.id} value={x.id}>{x.title} · {new Date(x.starts_at).toLocaleDateString("en-ZA",{timeZone:"Africa/Johannesburg"})}</option>)}</select></label>
 <label className="block">Person<select name="person" required className={field}><option value="">Select person</option>{p.data?.map(x=><option key={x.id} value={x.id}>{x.legal_first_name} {x.legal_surname} · {x.person_number}</option>)}</select></label><button className="rounded-lg bg-forest-950 px-4 py-2 text-white">Invite</button></form>
 <section className="rounded-xl border bg-white p-5"><h2 className="text-lg font-semibold">RSVP register</h2><p className="mt-1 text-sm text-stone-500">Responses are recorded against the original invitation. Organisers receive an in-app update when an invitee changes their response.</p>{!i.data?.length&&<p>No invitations recorded.</p>}{i.data?.map(x=><p key={x.id} className="border-t py-3 text-sm">{m.data?.find(y=>y.id===x.meeting_id)?.title??"Meeting"} · {p.data?.find(y=>y.id===x.person_id)?.person_number??"Person"} · {x.response}{x.responded_at?` · responded ${new Date(x.responded_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg",dateStyle:"medium",timeStyle:"short"})}`:" · awaiting response"}</p>)}</section></div></main>;
}
