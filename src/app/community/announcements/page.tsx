import { markAnnouncementRead } from "./actions";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type Item = { id:string; authority_id:string; title:string; body:string; kind:string; published_at:string };
export default async function CommunityAnnouncements() {
  const db = await createClient();
  const {data:{user},error:authError} = await db.auth.getUser();
  if (authError || !user) redirect("/login");
  const {data:links,error:linkError} = await db.schema("makgotla").from("person_account_links").select("authority_id").eq("user_id",user.id).eq("link_type","self").eq("verification_status","verified");
  const ids = [...new Set((links ?? []).map(x=>x.authority_id as string))];
  const result = ids.length ? await db.schema("makgotla").from("community_announcements").select("id,authority_id,title,body,kind,published_at").in("authority_id",ids).eq("status","published").order("published_at",{ascending:false}).limit(100) : null;
  const {data:deliveries} = await db.schema("makgotla").from("community_announcement_deliveries").select("announcement_id,read_at").eq("user_id",user.id);
  const items = (result?.data ?? []) as Item[];
  return <main className="min-h-screen bg-[#f7f6f1] text-stone-800">
    <header className="border-b bg-white"><div className="mx-auto max-w-3xl px-5 py-5">
      <Link href="/community/notifications" className="text-sm font-semibold text-forest-800">← Inbox</Link>
      <h1 className="mt-3 text-2xl font-bold text-forest-950">Community announcements</h1>
      <p className="mt-1 text-sm text-stone-600">Published updates from your verified authority.</p>
    </div></header>
    <div className="mx-auto max-w-3xl space-y-4 px-5 py-6">
      {(linkError || result?.error) && <p role="alert">Updates could not be loaded. Please try again.</p>}
      {!linkError && !result?.error && !items.length && <p>{ids.length ? "No published announcements yet." : "Your authority must verify your community identity first."}</p>}
      {items.map(x=><article key={x.id} className="rounded-xl border bg-white p-5">
        <p className="text-xs uppercase text-stone-500">{x.kind} · {new Date(x.published_at).toLocaleDateString("en-ZA",{timeZone:"Africa/Johannesburg"})}</p>
        <h2 className="mt-2 text-lg font-semibold text-forest-950">{x.title}</h2>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{x.body}</p>
        {deliveries?.find(d=>d.announcement_id===x.id)?.read_at ? <p className="mt-3 text-xs text-stone-500">Read</p> : <form action={markAnnouncementRead} className="mt-3"><input type="hidden" name="id" value={x.id}/><button className="text-sm font-semibold text-forest-800">Mark as read</button></form>}
      </article>)}
    </div>
  </main>;
}
