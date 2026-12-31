import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { createAnnouncement, changeAnnouncement, assignUnit, removeUnit } from "./actions";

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
  const {data:units,error:unitError} = await db.schema("makgotla").from("governance_units").select("id,name,unit_type").eq("authority_id",a.membership.authority_id).order("name");
  const {data:people,error:peopleError} = await db.schema("makgotla").from("people").select("id,legal_first_name,legal_surname,person_number").eq("authority_id",a.membership.authority_id).order("legal_surname").limit(500);
  const {data:assignments} = await db.schema("makgotla").from("community_unit_memberships").select("unit_id,person_id").eq("authority_id",a.membership.authority_id);
  const items = (data ?? []) as Item[];
  const status = (await searchParams).status;
  const messages:Record<string,string> = {assigned:"Unit membership added.",removed:"Unit membership removed.",created:"Draft saved.",published:"Announcement published.",withdrawn:"Announcement withdrawn.",invalid:"Check the announcement details.",error:"The action could not be completed."};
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
          <label className="block">Audience<select name="unit" className={field}><option value="">Entire authority</option>{(units ?? []).map(u=><option key={u.id} value={u.id}>{u.name} · {u.unit_type}</option>)}</select></label>
          <label className="block">Message<textarea name="body" required minLength={3} maxLength={10000} rows={6} className={field}/></label>
          <button className={button}>Save draft</button>
        </form>
      </section>
      <section className="rounded-xl border bg-white p-5">
        <h2 className="text-lg font-semibold">Unit audience membership</h2>
        <p className="my-2 text-sm text-stone-600">Assign people to a unit before publishing targeted updates. Delivery uses the membership at publication time.</p>
        {(unitError || peopleError) && <p role="alert">Audience options could not be loaded.</p>}
        <form action={assignUnit} className="space-y-3">
          <label className="block">Unit<select name="unit" required className={field}><option value="">Select unit</option>{(units ?? []).map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
          <label className="block">Person<select name="person" required className={field}><option value="">Select person</option>{(people ?? []).map(p=><option key={p.id} value={p.id}>{p.legal_first_name} {p.legal_surname} · {p.person_number}</option>)}</select></label>
          <button className={button}>Add membership</button>
        </form>
        {(assignments ?? []).map(m=><form key={m.unit_id+ m.person_id} action={removeUnit} className="mt-3 flex items-center justify-between gap-2 border-t pt-2">
          <input type="hidden" name="unit" value={m.unit_id}/><input type="hidden" name="person" value={m.person_id}/>
          <span className="text-sm">{units?.find(u=>u.id===m.unit_id)?.name} · {people?.find(p=>p.id===m.person_id)?.person_number}</span><button className="text-sm font-semibold">Remove</button>
        </form>)}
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
