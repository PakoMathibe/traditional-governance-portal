import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}) {
 const db=await createClient();
 const {data:{user},error}=await db.auth.getUser();
 if(error||!user) redirect("/login");
 const {id}=await params;
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) notFound();
 const {data:links,error:linkError}=await db.schema("makgotla").from("person_account_links").select("authority_id").eq("user_id",user.id).eq("link_type","self").eq("verification_status","verified").limit(100);
 if(linkError||!links?.length) notFound();
 const admin=createAdminClient();
 const {data:doc,error:docError}=await admin.schema("makgotla").from("governance_documents").select("storage_path").eq("id",id).in("authority_id",[...new Set(links.map(x=>x.authority_id))]).eq("document_status","published").maybeSingle();
 if(docError||!doc) notFound();
 const {data,error:signError}=await admin.storage.from("makgotla-governance-records").createSignedUrl(doc.storage_path,60);
 if(signError||!data?.signedUrl) notFound();
 redirect(data.signedUrl);
}
