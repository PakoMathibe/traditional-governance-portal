import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { createAnnouncement, changeAnnouncement } from "./actions";

type Item = { id:string; title:string; body:string; kind:string; status:string; created_at:string; published_at:string|null };
const field = "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm";
const button = "rounded-lg bg-forest-950 px-4 py-2 text-sm font-semibold text-white";
export default async function Announcements({searchParams}:{searchParams:Promise<{status?:string}>}) {
  const a = await verifyOfficialAccess();
  if (a.status === "unauthenticated") redirect("/official-access");
  if (a.status !== "authorised" || a.membership.role_code !== "authority_admin") redirect("/official?error=unauthorised");
  const db = await createClient();
  const {data,error} = await db.schema("makgotla").from("community_announcements")
    .select("id,title,body,kind,status,created_at,published_at").eq("authority_id",a.membership.authority_id).order("created_at",{ascending:false}).limit(200);
  const items = (data ?? []) as Item[];
  const status = (await searchParams).status;
  const messages:Record<string,string> = {created:"Draft saved.",published:"Announcement published.",withdrawn:"Announcement withdrawn.",invalid:"Check the announcement details.",error:"The action could not be completed."};
  return <main className="min-h-screen bg-[#f7f6f1] text-stone-800">
    <header className="border-b bg-white"><div className="mx-auto max-w-4xl px-5 py-5">
      <Link href="/official" className="text-sm font-semibold text-forest-800">← Official workspace</Link>
      <h1 className="mt-3 text-2xl font-bold text-forest-950">Community announcements</h1>
      <p className="mt-1 text-sm text-stone-600">Create and publish authority-wide notices, announcements and newsletters.</p>
    </div></header>
    <div className="mx-auto max-w-4xl space-y-5 px-5 py-6">
      {status && messages[status] && <p role="status" className="rounded-lg bg-white p-3">{messages[status]}</p>}
      {error && <p role="alert">Announcements could not be loaded.</p>}
      <section className="rounded-xl border bg-white p-5">
        <h2 className="mb-4 text-lg font-semibold">New draft</h2>
        <form action={createAnnouncement} className="space-y-4">
          <label className="block">Title<input name="title" required minLength={3} maxLength={180} className={field}/></label>
          <label className="block">Type<select name="kind" className={field}><option value="announcement">Announcement</option><option value="notice">Notice</option><option value="newsletter">Newsletter</option></select></label>
          <label className="block">Message<textarea name="body" required minLength={3} maxLength={10000} rows={6} className={field}/></label>
          <button className={button}>Save draft</button>
        </form>
      </section>
      <section className="space-y-3"><h2 className="text-lg font-semibold">Publication register</h2>
        {!items.length && !error && <p>No announcements yet.</p>}
        {items.map(x => <article key={x.id} className="rounded-xl border bg-white p-5">
          <p className="text-xs uppercase text-stone-500">{x.kind} · {x.status}</p>
          <h3 className="mt-1 font-semibold">{x.title}</h3>
          <p className="mt-2 whitespace-pre-wrap text-sm">{x.body}</p>
          {x.published_at && <p className="mt-2 text-xs text-stone-500">Published {new Date(x.published_at).toLocaleDateString("en-ZA",{timeZone:"Africa/Johannesburg"})}</p>}
          {x.status !== "withdrawn" && <form action={changeAnnouncement} className="mt-4">
            <input type="hidden" name="id" value={x.id}/><input type="hidden" name="action" value={x.status === "draft" ? "publish" : "withdraw"}/>
            <button className={button}>{x.status === "draft" ? "Publish to community" : "Withdraw publication"}</button>
          </form>}
        </article>)}
      </section>
    </div>
  </main>;
}
