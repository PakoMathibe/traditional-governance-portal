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
