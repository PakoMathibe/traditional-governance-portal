import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { scheduleMeeting, changeMeetingStatus } from "./actions";

const field = "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm";
const button = "rounded-lg bg-forest-950 px-4 py-2 text-sm font-semibold text-white";
const format = (s:string) => new Date(s).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg",dateStyle:"medium",timeStyle:"short"});
export default async function Meetings({searchParams}:{searchParams:Promise<{status?:string}>}) {
  const a = await verifyOfficialAccess();
  if (a.status === "unauthenticated") redirect("/official-access");
  if (a.status !== "authorised" || a.membership.role_code !== "authority_admin") redirect("/official?error=unauthorised");
  const db = await createClient();
  const {data:bodies,error:bodyError} = await db.schema("makgotla").from("governance_bodies").select("id,name,body_status").eq("authority_id",a.membership.authority_id).order("name");
  const {data:meetings,error} = await db.schema("makgotla").from("governance_meetings").select("id,body_id,meeting_number,title,meeting_type,meeting_status,starts_at,ends_at,venue,agenda,quorum_required").eq("authority_id",a.membership.authority_id).order("starts_at",{ascending:false}).limit(200);
  const status = (await searchParams).status;
  const messages:Record<string,string> = {created:"Meeting scheduled.",updated:"Meeting status updated.",invalid:"Check the meeting details.",error:"The action could not be completed."};
  return <main className="min-h-screen bg-[#f7f6f1] text-stone-800">
    <header className="border-b bg-white"><div className="mx-auto max-w-4xl px-5 py-5">
      <Link href="/official" className="text-sm font-semibold text-forest-800">← Official workspace</Link>
      <h1 className="mt-3 text-2xl font-bold text-forest-950">Meetings register</h1>
      <p className="mt-1 text-sm text-stone-600">Schedule governance meetings and track their status. Times are South African time.</p>
    </div></header>
    <div className="mx-auto max-w-4xl space-y-5 px-5 py-6">
      <Link href="/official/meetings/invitations" className="inline-block font-semibold text-forest-800">Manage invitations and RSVPs →</Link>
      <Link href="/official/meetings/attendance" className="ml-4 inline-block font-semibold text-forest-800">Attendance and quorum →</Link>
      <Link href="/official/meetings/minutes" className="ml-4 inline-block font-semibold text-forest-800">Minutes and resolutions →</Link><Link href="/official/meetings/agenda" className="ml-4 inline-block font-semibold text-forest-800">Meeting agenda →</Link><Link href="/official/meetings/pack" className="ml-4 inline-block font-semibold text-forest-800">Meeting pack →</Link>\n      <Link href="/official/governance/notifications" className="ml-4 inline-block font-semibold text-forest-800">Notification settings →</Link>
      {status && messages[status] && <p role="status" className="rounded-lg bg-white p-3">{messages[status]}</p>}
      {(error || bodyError) && <p role="alert">Meeting data could not be loaded.</p>}
      <section className="rounded-xl border bg-white p-5">
        <h2 className="mb-4 text-lg font-semibold">Schedule a meeting</h2>
        {!bodies?.length && <p className="text-sm">Create a governance body first.</p>}
        <form action={scheduleMeeting} className="space-y-3">
          <label className="block">Governance body<select name="body" required className={field}><option value="">Select body</option>{bodies?.filter(b=>b.body_status==="active").map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
          <label className="block">Title<input name="title" required minLength={2} maxLength={180} className={field}/></label>
          <label className="block">Meeting type<select name="type" className={field}>{["ordinary","special","annual","emergency","other"].map(t=><option key={t} value={t}>{t}</option>)}</select></label>
          <label className="block">Start (SAST)<input type="datetime-local" name="start" required className={field}/></label>
          <label className="block">End (SAST, optional)<input type="datetime-local" name="end" className={field}/></label>
          <label className="block">Venue<input name="venue" maxLength={300} className={field}/></label>
          <label className="block">Quorum required<input name="quorum" type="number" min={0} max={10000} defaultValue={0} className={field}/></label>
          <label className="block">Agenda<textarea name="agenda" rows={4} maxLength={10000} className={field}/></label>
          <button className={button}>Schedule meeting</button>
        </form>
      </section>
      <section className="space-y-3"><h2 className="text-lg font-semibold">Meeting register</h2>
        {!meetings?.length && !error && <p>No meetings recorded.</p>}
        {meetings?.map(m=><article key={m.id} className="rounded-xl border bg-white p-5">
          <p className="text-xs uppercase text-stone-500">{m.meeting_type} · {m.meeting_status}</p>
          <h3 className="font-semibold">{m.title}</h3>
          <p className="text-sm">{bodies?.find(b=>b.id===m.body_id)?.name} · {format(m.starts_at)}</p>
          {m.ends_at && <p className="text-sm">Ends: {format(m.ends_at)}</p>}
          {m.venue && <p className="text-sm">Venue: {m.venue}</p>}
          <p className="text-sm">Quorum required: {m.quorum_required}</p>
          {m.agenda && <p className="mt-2 whitespace-pre-wrap text-sm">{m.agenda}</p>}
          {m.meeting_status==="scheduled" && <form action={changeMeetingStatus} className="mt-3 flex flex-wrap gap-2">
            <input type="hidden" name="id" value={m.id}/>
            <select name="meetingStatus" className={field} defaultValue=""><option value="" disabled>Change status</option><option value="held">Held</option><option value="postponed">Postponed</option><option value="cancelled">Cancelled</option></select>
            <button className={button}>Update status</button>
          </form>}
        </article>)}
      </section>
    </div>
  </main>;
}
