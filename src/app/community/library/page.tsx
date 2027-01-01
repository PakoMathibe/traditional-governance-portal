import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const categories=["constitution","customary_instrument","policy","procedure","minutes","resolution","report","circular","other"];
export default async function CommunityLibrary({searchParams}:{searchParams:Promise<{q?:string;category?:string;page?:string}>}) {
 const db=await createClient();
 const {data:{user},error:authError}=await db.auth.getUser();
 if(authError||!user) redirect("/login");
 const {data:links,error:linkError}=await db.schema("makgotla").from("person_account_links").select("authority_id").eq("user_id",user.id).eq("link_type","self").eq("verification_status","verified").limit(100);
 const ids=[...new Set((links??[]).map(x=>x.authority_id))];
 const p=await searchParams, q=(p.q??"").replace(/[^a-zA-Z0-9 .-]/g,"").trim().slice(0,100), category=categories.includes(p.category??"")?p.category!:"";
 const n=Number(p.page), page=Number.isSafeInteger(n)&&n>0&&n<=10000?n:1;
 let rows:{id:string;title:string;category:string;reference_number:string|null;description:string|null;version_number:number;effective_date:string|null;authority_id:string}[]=[];
 let total=0, failed=Boolean(linkError);
 const names:Record<string,string>={};
 if(ids.length&&!linkError){
  const admin=createAdminClient();
  let query=admin.schema("makgotla").from("governance_documents").select("id,title,category,reference_number,description,version_number,effective_date,authority_id",{count:"exact"}).in("authority_id",ids).eq("document_status","published");
  if(q) query=query.or("title.ilike.%"+q+"%,reference_number.ilike.%"+q+"%");
  if(category) query=query.eq("category",category);
  const [docs,authorities]=await Promise.all([query.order("updated_at",{ascending:false}).order("id",{ascending:false}).range((page-1)*25,page*25-1),admin.schema("makgotla").from("traditional_authorities").select("id,name").in("id",ids)]);
  failed=Boolean(docs.error||authorities.error); rows=docs.data??[];total=docs.count??0;
  for(const a of authorities.data??[]) names[a.id]=a.name;
 }
 const href=(num:number)=>"/community/library?"+new URLSearchParams({q,category,page:String(num)}).toString();
 return <main className="min-h-screen bg-[#f7f6f1] text-stone-800"><header className="border-b bg-white"><div className="mx-auto max-w-4xl px-4 py-4"><Link href="/community" className="font-semibold text-forest-800">← Community portal</Link><h1 className="mt-3 text-2xl font-bold text-forest-950">Governance document library</h1><p className="text-sm text-stone-600">Published documents from your linked traditional authorities.</p></div></header>
 <div className="mx-auto max-w-4xl space-y-4 px-4 py-5 pb-24">
 <form method="get" className="grid gap-3 rounded-xl border bg-white p-4 sm:grid-cols-2"><label className="text-sm">Title or reference<input name="q" defaultValue={q} maxLength={100} className="mt-1 w-full rounded-lg border p-2"/></label><label className="text-sm">Category<select name="category" defaultValue={category} className="mt-1 w-full rounded-lg border p-2"><option value="">All categories</option>{categories.map(c=><option key={c} value={c}>{c.replaceAll("_"," ")}</option>)}</select></label><div className="flex gap-4"><button className="rounded-lg bg-forest-950 px-4 py-2 text-white">Search</button><Link href="/community/library" className="self-center text-sm underline">Clear</Link></div></form>
 {failed&&<p role="alert">The library could not be fully loaded. Please try again.</p>}
 {!ids.length&&!linkError&&<p className="rounded-xl border bg-white p-4">A verified community identity is required to view your authority's library.</p>}
 {!failed&&ids.length>0&&!rows.length&&<p className="rounded-xl border bg-white p-4">No published documents match this view.</p>}
 {rows.map(d=><article key={d.id} className="space-y-2 rounded-xl border bg-white p-4"><p className="text-xs uppercase text-stone-500">{d.category.replaceAll("_"," ")} · Version {d.version_number}</p><h2 className="text-lg font-semibold text-forest-950">{d.title}</h2><p className="text-sm text-stone-600">{names[d.authority_id]??"Traditional authority"}{d.reference_number?" · "+d.reference_number:""}</p>{d.description&&<p className="whitespace-pre-wrap text-sm">{d.description}</p>}{d.effective_date&&<p className="text-sm">Effective: {d.effective_date}</p>}<Link href={"/community/library/"+d.id+"/acknowledge"} className="inline-block rounded-lg border px-4 py-2 text-sm font-semibold">Acknowledgement</Link> <a href={"/community/library/"+d.id} className="inline-block rounded-lg bg-forest-950 px-4 py-2 text-sm font-semibold text-white">Open document</a></article>)}
 {total>25&&<nav className="flex gap-4 text-sm" aria-label="Library pages">{page>1&&<Link className="underline" href={href(page-1)}>Previous</Link>}<span>Page {page} of {Math.ceil(total/25)}</span>{page*25<total&&<Link className="underline" href={href(page+1)}>Next</Link>}</nav>}
 </div></main>;
}
