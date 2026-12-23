"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {createClient} from "@/lib/supabase/server";
export async function respondWitness(f:FormData){
 const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");
 const v=String(f.get("id")??""),answer=String(f.get("answer")??"");
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)||!["accepted","declined"].includes(answer))redirect("/community/services/appeal-witnesses?status=failed");
 const {error}=await db.schema("makgotla").rpc("respond_appeal_witness",{v,answer});
 if(error)redirect("/community/services/appeal-witnesses?status=failed");
 revalidatePath("/community/services/appeal-witnesses");revalidatePath("/official/land/appeal-witnesses");redirect("/community/services/appeal-witnesses?status=saved");
}

export async function submitWitnessStatement(f:FormData){
 const db=await createClient();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/login");
 const v=String(f.get("id")??""),body=String(f.get("body")??"").trim(),declaration=String(f.get("declaration")??"").trim(),c=String(f.get("conflict")??"");
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)||body.length<10||body.length>4000||declaration.length<10||declaration.length>2000||!["yes","no"].includes(c))redirect("/community/services/appeal-witnesses?status=failed");
 const {error}=await db.schema("makgotla").rpc("submit_appeal_witness_statement",{v,body,conflict:c==="yes",declaration});
 if(error)redirect("/community/services/appeal-witnesses?status=failed");
 revalidatePath("/community/services/appeal-witnesses");revalidatePath("/official/land/appeal-witnesses");redirect("/community/services/appeal-witnesses?status=statement");
}
