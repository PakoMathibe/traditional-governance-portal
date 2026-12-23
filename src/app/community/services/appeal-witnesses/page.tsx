import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {respondWitness} from "./actions";
type Witness={id:string;person_id:string;reason:string;response:string|null;scheduled_at:string;venue:string;status:string};
export default async function Page({searchParams}:{searchParams:Promise<{status?:string}>}){
 const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");
 const {data,error}=await db.schema("makgotla").rpc("appeal_witness_register");const status=(await searchParams).status;
 const rows=(data??[]) as Witness[];
 return <main className="min-h-screen bg-[#f7f6f1] p-5"><div className="mx-auto max-w-3xl space-y-4"><Link href="/community/services/succession-appeals">← Succession appeals</Link><h1 className="text-2xl font-semibold">Witness invitations</h1>{status?<p role="status">{status==="saved"?"Response saved.":"Response could not be saved."}</p>:null}{error?<p role="alert">Invitations could not be loaded.</p>:null}{rows.length===0?<p>No invitations available.</p>:rows.map(w=><section key={w.id} className="space-y-2 rounded-xl bg-white p-5"><h2 className="font-semibold">Witness invitation</h2><p>{new Date(w.scheduled_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})} · {w.venue}</p><p>Reason: {w.reason}</p><p>Response: {w.response??"Pending"}</p>{w.status==="scheduled"&&new Date(w.scheduled_at).getTime()>Date.now()?<form action={respondWitness}><input type="hidden" name="id" value={w.id}/><button name="answer" value="accepted" className="rounded bg-forest-950 px-3 py-2 text-white">Accept</button> <button name="answer" value="declined" className="rounded border px-3 py-2">Decline</button></form>:null}</section>)}</div></main>;
}
