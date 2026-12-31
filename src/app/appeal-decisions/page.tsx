import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { acknowledgeDecision } from "./actions";
export default async function AppealDecisions({searchParams}:{searchParams:Promise<{status?:string}>}){
 const db=await createClient();
 const {data:{user}}=await db.auth.getUser();
 if(!user)redirect("/login");
 // RLS limits the actual recipient query to verified links; use the recipient RPC below.
 const r=await db.schema("makgotla").rpc("my_appeal_publications");
 const status=(await searchParams).status;
 const items=(r.data??[]) as {appeal_id:string;publication_note:string;published_at:string;acknowledged_at:string|null;outcome:string;reasons:string}[];
 return <main className="min-h-screen bg-[#f7f6f1] p-5"><div className="mx-auto max-w-3xl space-y-4">
 <h1 className="text-2xl font-semibold">Published appeal decisions</h1>
 {status?<p role="status">{status==="acknowledged"?"Receipt acknowledged.":"Unable to acknowledge."}</p>:null}
 {r.error?<p role="alert">Unable to load decisions.</p>:null}
 {items.length===0?<p>No published decisions available.</p>:items.map(p=><section key={p.appeal_id} className="space-y-2 rounded-xl bg-white p-5">
 <h2 className="font-semibold">Appeal {p.appeal_id}</h2><p>Outcome: {p.outcome}</p><p>{p.reasons}</p><p>{p.publication_note}</p>
 {p.acknowledged_at?<p>Receipt acknowledged.</p>:<form action={acknowledgeDecision}><input type="hidden" name="id" value={p.appeal_id}/><button className="rounded bg-forest-950 px-4 py-2 text-white">Acknowledge receipt</button></form>}
 </section>)}
 </div></main>;
}
