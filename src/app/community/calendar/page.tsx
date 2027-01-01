import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { respond } from "./actions";
export default async function Calendar({searchParams}:{searchParams:Promise<{status?:string}>}) {
 const db=await createClient(); const {data:{user}}=await db.auth.getUser(); if(!user) redirect("/login");
 const {data,error}=await db.schema("makgotla").rpc("my_meeting_invitations");
 type Invitation={id:string;meeting_id:string;meeting_status:string;response:string;title:string;starts_at:string;venue:string|null;agenda:string|null};
 const invitations=(data??[]) as Invitation[];\n const meetingIds=[...new Set(invitations.map(i=>i.meeting_id).filter((id):id is string=>Boolean(id)))];\n const {data:publishedPacks,error:packError}=meetingIds.length?await db.schema("makgotla").from("governance_meeting_pack_publications").select("id,meeting_id,publication_number,published_at").in("meeting_id",meetingIds).order("publication_number",{ascending:false}):{data:[],error:null};
 const status=(await searchParams).status;
 const messages:Record<string,string>={saved:"Response saved.",invalid:"Invalid response.",error:"Response could not be saved."};
 return <main className="min-h-screen bg-[#f7f6f1] text-stone-800"><header className="border-b bg-white"><div className="mx-auto max-w-3xl px-5 py-5"><Link href="/community" className="text-sm font-semibold text-forest-800">← Community home</Link><h1 className="mt-3 text-2xl font-bold text-forest-950">Meeting calendar</h1><p className="text-sm text-stone-600">Your invitations and meeting responses. Times are SAST.</p></div></header>
 <div className="mx-auto max-w-3xl space-y-4 px-5 py-6">{status&&messages[status]&&<p role="status">{messages[status]}</p>}
 {(error||packError)&&<p role="alert">Some calendar or meeting-pack information could not be loaded.</p>}{!error&&!invitations.length&&<p>No meeting invitations yet. Your authority can invite your verified community identity.</p>}
 {invitations.map(m=><article key={m.id} className="rounded-xl border bg-white p-5"><p className="text-xs uppercase text-stone-500">{m.meeting_status} · RSVP: {m.response}</p><h2 className="mt-2 text-lg font-semibold">{m.title}</h2><p>{new Date(m.starts_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg",dateStyle:"medium",timeStyle:"short"})}</p>{m.venue&&<p>Venue: {m.venue}</p>}{m.agenda&&<p className="mt-2 whitespace-pre-wrap text-sm">{m.agenda}</p>}{(publishedPacks??[]).filter(p=>p.meeting_id===m.meeting_id).map(p=><Link key={p.id} href={"/community/calendar/pack/"+p.id} className="mt-3 inline-flex rounded-lg border border-forest-800 px-3 py-2 text-sm font-semibold text-forest-800">Meeting pack · Edition {p.publication_number}</Link>)}
 {m.meeting_status==="scheduled"&&<form action={respond} className="mt-4 flex flex-wrap gap-2"><input type="hidden" name="id" value={m.id}/>{["accepted","tentative","declined"].map(v=><button key={v} name="response" value={v} className="rounded-lg border px-3 py-2 text-sm">{v==="accepted"?"Attend":v==="tentative"?"Maybe":"Decline"}</button>)}</form>}</article>)}</div></main>;
}
