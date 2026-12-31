import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

type TimelineEvent = {
  appeal_id: string; event_at: string; event_type: string;
  actor_id: string | null; summary: string; details: Record<string, unknown> | null;
};

export default async function AppealTimeline({searchParams}:{searchParams:Promise<{appeal?:string}>}) {
  const access=await verifyOfficialAccess();
  if(access.status!=="authorised"||access.membership.role_code!=="authority_admin") redirect("/official-access");
  const params=await searchParams;
  const appealId=params.appeal??"";
  if(appealId&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(appealId)) redirect("/official/land/appeal-timeline");
  const db=await createClient();
  const [appeals,timeline]=await Promise.all([
    db.schema("makgotla").from("succession_decision_appeals").select("id,case_reference,submitted_at,status,outcome")
      .eq("authority_id",access.membership.authority_id).order("submitted_at",{ascending:false}).limit(500),
    db.schema("makgotla").rpc("appeal_lifecycle_timeline",{p_appeal_id:appealId||null})
  ]);
  const events=(timeline.data??[]) as TimelineEvent[];
  const selected=(appeals.data??[]).find(a=>a.id===appealId);
  const format=(value:string)=>new Date(value).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg",dateStyle:"medium",timeStyle:"short"});
  return <main className="min-h-screen bg-[#f7f6f1] p-5"><div className="mx-auto max-w-6xl space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><Link href="/official/land/appeals">← Decision appeals</Link><h1 className="mt-2 text-2xl font-semibold">Appeal lifecycle timeline</h1>
      <p className="text-sm text-slate-600">Chronological audit view of appeal events within this authority.</p></div>
      <div className="flex flex-wrap gap-2">{selected?<Link className="rounded border bg-white px-3 py-2" href={"/official/land/appeal-record?appeal="+selected.id}>Open case report</Link>:null}<Link className="rounded border bg-white px-3 py-2" href="/official/land/appeal-implementation">Implementation</Link>
      <Link className="rounded border bg-white px-3 py-2" href="/official/land/appeal-execution">Execution</Link></div>
    </div>
    <section className="rounded-xl bg-white p-4"><form method="get" className="flex flex-wrap items-end gap-3">
      <label className="min-w-64 flex-1 text-sm">Filter by appeal
        <select name="appeal" defaultValue={appealId} className="mt-1 w-full rounded border p-2">
          <option value="">All appeals</option>
          {(appeals.data??[]).map(a=><option key={a.id} value={a.id}>{a.case_reference} · {a.status}{a.outcome?" · "+a.outcome:""}</option>)}
        </select>
      </label>
      <button className="rounded bg-forest-950 px-4 py-2 text-white">Apply filter</button>
      <Link className="rounded border px-4 py-2" href="/official/land/appeal-timeline">Clear</Link>
      <a className="rounded border px-4 py-2" href={"/official/land/appeal-timeline/export"+(appealId?"?appeal="+encodeURIComponent(appealId):"")}>Export CSV</a>
    </form></section>
    {appeals.error||timeline.error?<p role="alert" className="rounded bg-red-50 p-3 text-red-800">Unable to load the appeal timeline. Check authority access and database permissions.</p>:null}
    <section className="grid gap-3 sm:grid-cols-3">
      <div className="rounded-xl bg-white p-4"><p className="text-sm text-slate-500">Appeals in register</p><p className="text-2xl font-semibold">{appeals.data?.length??0}</p></div>
      <div className="rounded-xl bg-white p-4"><p className="text-sm text-slate-500">Events in view</p><p className="text-2xl font-semibold">{events.length}</p></div>
      <div className="rounded-xl bg-white p-4"><p className="text-sm text-slate-500">Viewing</p><p className="text-lg font-semibold">{selected?selected.id.slice(0,8):"All appeals"}</p></div>
    </section>
    <section className="space-y-3">
      {events.length===0?<div className="rounded-xl bg-white p-6 text-slate-600">No lifecycle events are available for this selection yet.</div>:events.map((event,index)=><article key={event.appeal_id+"-"+event.event_type+"-"+event.event_at+"-"+index} className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-semibold">{event.summary}</p><p className="text-xs text-slate-500">{event.event_type.replaceAll("_"," ")}</p></div>
          <time className="text-sm text-slate-600">{format(event.event_at)}</time></div>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-500"><span>Appeal: {event.appeal_id}</span>{event.actor_id?<span>Actor: {event.actor_id}</span>:null}</div>
        {event.details&&Object.keys(event.details).length>0?<details className="mt-3 text-sm"><summary className="cursor-pointer text-slate-600">Event details</summary><pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded bg-slate-50 p-3 text-xs">{JSON.stringify(event.details,null,2)}</pre></details>:null}
      </article>)}
    </section>
    <p className="text-xs text-slate-500">Times are displayed in South African time. Evidence and witness statement contents are not reproduced; only workflow events and review metadata are shown.</p>
  </div></main>;
}
