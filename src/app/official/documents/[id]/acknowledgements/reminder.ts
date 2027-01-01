"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {createClient} from "@/lib/supabase/server";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
export async function sendReminder(form:FormData){
 const a=await verifyOfficialAccess();if(a.status!=="authorised"||a.membership.role_code!=="authority_admin")redirect("/official");
 const id=String(form.get("id")??""),version=Number(form.get("version"));
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))redirect("/official/documents");
 const back=(status:string):never=>redirect("/official/documents/"+id+"/acknowledgements?status="+status);
 if(!Number.isSafeInteger(version)||version<1)back("error");
 const db=await createClient();const {data,error}=await db.schema("makgotla").rpc("remind_document_acknowledgements",{p_document:id,p_version:version});
 if(error||typeof data!=="number"||data<0)back("error");
 revalidatePath("/official/documents/"+id+"/acknowledgements");back("reminded");
}