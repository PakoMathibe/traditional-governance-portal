"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {createClient} from "@/lib/supabase/server";
export async function acknowledge(form:FormData){
 const id=String(form.get("id")??""), person=String(form.get("person")??""), version=Number(form.get("version"));
 if(!/^[0-9a-f-]{36}$/i.test(id))redirect("/community/library");
 const back=(s:string):never=>redirect("/community/library/"+id+"/acknowledge?status="+s);
 if(form.get("confirm")!=="on"||!Number.isSafeInteger(version)||version<1)back("error");
 const db=await createClient();const {data,error}=await db.schema("makgotla").rpc("acknowledge_document",{p_document:id,p_version:version,p_person:person});
 if(error||!data)back("error");revalidatePath("/community/library/"+id+"/acknowledge");back("saved");
}