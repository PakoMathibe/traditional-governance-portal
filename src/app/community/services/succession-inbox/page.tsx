import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { acknowledgeNotice } from "./actions";

type Notice={id:string;event_type:string;message:string;created_at:string;read_at:string|null};
export default async function SuccessionInbox(){
 const db=await createClient();
 const {data:{user},error:authError}=await db.auth.getUser();
 if(authError||!user)redirect("/login");
 const {data,error}=await db.schema("makgotla").from("succession_notifications")
  .select("id,event_type,message,created_at,read_at").order("created_at",{ascending:false}).limit(100);
 const notices=(data??[]) as Notice[];
 return <main className="min-h-screen bg-[#f7f6f1]">
 <header className="border-b border-stone-200 bg-white"><div className="mx-auto max-w-4xl px-5 py-5">
 <Link href="/community/services/land" className="text-sm font-semibold text-forest-800">← Land services</Link>
 <h1 className="mt-2 text-2xl font-semibold text-forest-950">Succession notifications</h1>
 <p className="mt-1 text-sm text-stone-600">Hearing invitations, outcomes and issue updates for your verified person record.</p>
 </div></header>
 <section className="mx-auto max-w-4xl space-y-3 px-5 py-8">
 {error?<p role="alert">Notifications could not be loaded. Please try again.</p>:notices.length===0?<p className="rounded-xl bg-white p-5">No notifications yet.</p>:notices.map(n=><article key={n.id} className="rounded-xl border border-stone-200 bg-white p-5">
 <div className="flex flex-wrap justify-between gap-2"><h2 className="font-semibold text-forest-950 capitalize">{n.event_type.replaceAll("_"," ")}</h2><span className="text-xs text-stone-600">{n.read_at?"Read":"Unread"}</span></div>
 <p className="mt-2 text-sm">{n.message}</p><p className="mt-2 text-xs text-stone-500">{new Date(n.created_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})}</p>
 {!n.read_at?<form action={acknowledgeNotice} className="mt-3"><input type="hidden" name="id" value={n.id}/><button className="rounded-lg bg-forest-950 px-3 py-2 text-sm text-white">Mark as read</button></form>:null}
 </article>)}
 </section></main>;
}
