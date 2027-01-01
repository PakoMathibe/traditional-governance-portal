import Link from "next/link";
import {redirect} from "next/navigation";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
import {createClient} from "@/lib/supabase/server";
export default async function Workload(){
 const a=await verifyOfficialAccess();
 if(a.status==="unauthenticated")redirect("/official-access");
 if(a.status!=="authorised"||a.membership.role_code!=="authority_admin")redirect("/official?error=unauthorised");
 const db=(await createClient()).schema("makgotla");
 const {data,error}=await db.rpc("pack_case_official_workload",{p_authority:a.membership.authority_id});
 const people=data??[];
 return <main className="min-h-screen bg-[#f7f6f1] p-5 text-stone-800"><div className="mx-auto max-w-5xl space-y-5">
 <Link href="/official/meetings/pack/distribution/escalation/register" className="text-sm font-semibold text-forest-800">← Case register</Link>
 <header className="rounded-xl border bg-white p-5"><p className="text-xs font-semibold uppercase text-gold-700">Governance administration · S82</p><h1 className="mt-2 text-2xl font-semibold text-forest-950">Official workload</h1><p className="mt-1 text-sm">Current active authority officials and their assigned escalation cases.</p></header>
 {error?<p role="alert" className="rounded-xl border bg-white p-5">Workload unavailable. Refresh to retry.</p>:<>
 <div className="grid gap-3 sm:grid-cols-3">{[["Eligible officials",people.length],["Open assigned",people.reduce((n:number,u:{open_cases:number})=>n+Number(u.open_cases),0)],["In progress assigned",people.reduce((n:number,u:{in_progress_cases:number})=>n+Number(u.in_progress_cases),0)]].map(([label,value])=><div key={label} className="rounded-xl border bg-white p-4"><p className="text-sm text-stone-600">{label}</p><p className="text-2xl font-semibold text-forest-950">{value}</p></div>)}</div>
 <section className="rounded-xl border bg-white p-5"><h2 className="text-lg font-semibold">Workload by official</h2><p className="text-sm text-stone-600">Resolved cases are excluded. Officials with inactive memberships are not listed; their assignments remain in the case register.</p>
 {!people.length&&<p className="mt-4">No eligible officials found.</p>}
 {people.map((u:{user_id:string;display_name:string;role_title:string;open_cases:number;in_progress_cases:number})=><article key={u.user_id} className="mt-3 rounded-lg border p-4"><h3 className="font-semibold text-forest-950">{u.display_name}</h3><p className="text-sm text-stone-600">{u.role_title||"Authority official"}</p><p className="mt-2 text-sm">{u.open_cases} open · {u.in_progress_cases} in progress</p></article>)}
 </section></>}
 </div></main>;
}
