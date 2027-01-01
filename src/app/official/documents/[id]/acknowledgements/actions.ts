"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {createClient} from "@/lib/supabase/server";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
export async function setRequirement(form:FormData){
 const a=await verifyOfficialAccess();if(a.status!=="authorised"||a.membership.role_code!=="authority_admin")redirect("/official");
 const id=String(form.get("id")??""),version=Number(form.get("version")), mode=String(form.get("mode"));
 if(!/^[0-9a-f-]{36}$/i.test(id))redirect("/official/documents");
 const back=(s:string):never=>redirect("/official/documents/"+id+"/acknowledgements?status="+s);
 if(!Number.isSafeInteger(version)||version<1||!["mandatory","optional"].includes(mode))back("error");
 const db=await createClient();const {data,error}=await db.schema("makgotla").rpc("set_document_acknowledgement",{p_document:id,p_version:version,p_mandatory:mode==="mandatory"});
 if(error||!data)back("error");revalidatePath("/official/documents/"+id+"/acknowledgements");back("saved");
}