import Link from "next/link";
import {redirect,notFound} from "next/navigation";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";
import {acknowledge} from "./actions";
export default async function Page({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{status?:string}>}){
 const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");
 const {id}=await params;if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))notFound();
 const {data:rows,error}=await db.schema("makgotla").rpc("my_document_acknowledgements");
 if(error)throw new Error("Unable to load acknowledgements");
 const matches=(rows??[]).filter((x:{document_id:string})=>x.document_id===id);
 if(!matches.length)notFound();
 const admin=createAdminClient();const {data:doc}=await admin.schema("makgotla").from("governance_documents").select("title,version_number").eq("id",id).eq("document_status","published").maybeSingle();if(!doc)notFound();
 const status=(await searchParams).status;
 return <main className="mx-auto max-w-2xl space-y-4 p-5"><Link href="/community/library" className="underline">← Document library</Link><h1 className="text-2xl font-bold">{doc.title}</h1><p>Version {doc.version_number}</p><a href={"/community/library/"+id} className="underline">Open document</a>
 {status==="saved"&&<p role="status">Acknowledgement recorded.</p>}{status==="error"&&<p role="alert">Could not record acknowledgement. Refresh and try again.</p>}
 {matches.map((x:{person_id:string;version_number:number;mandatory:boolean;acknowledged_at:string|null})=><section key={x.person_id} className="rounded-xl border p-4"><p>{x.mandatory?"Mandatory":"Optional"} acknowledgement · {x.person_id}</p>{x.acknowledged_at?<p>Recorded {new Date(x.acknowledged_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})} SAST</p>:<form action={acknowledge}><input type="hidden" name="id" value={id}/><input type="hidden" name="version" value={x.version_number}/><input type="hidden" name="person" value={x.person_id}/><label className="block"><input type="checkbox" required name="confirm"/> I acknowledge this version of the document.</label><button className="mt-3 rounded bg-forest-950 px-4 py-2 text-white">Record acknowledgement</button></form>}</section>)}</main>;
}