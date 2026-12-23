"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {createClient} from "@/lib/supabase/server";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
export async function inviteWitness(f:FormData){
 const access=await verifyOfficialAccess();if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official-access");
 const v=String(f.get("hearing")??""),p=String(f.get("person")??""),why=String(f.get("reason")??"").trim();
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 if(!uuid.test(v)||!uuid.test(p)||why.length<10||why.length>2000)redirect("/official/land/appeal-witnesses?status=failed");
 const db=await createClient();const {error}=await db.schema("makgotla").rpc("invite_appeal_witness",{v,p,why});
 if(error)redirect("/official/land/appeal-witnesses?status=failed");
 revalidatePath("/official/land/appeal-witnesses");revalidatePath("/community/services/appeal-witnesses");redirect("/official/land/appeal-witnesses?status=saved");
}

export async function reviewWitnessStatement(f:FormData){
 const access=await verifyOfficialAccess();if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official-access");
 const v=String(f.get("id")??""),result=String(f.get("result")??""),notes=String(f.get("notes")??"").trim();
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)||!["verified","inconclusive","not_verified"].includes(result)||notes.length<10||notes.length>4000)redirect("/official/land/appeal-witnesses?status=failed");
 const db=await createClient();const {error}=await db.schema("makgotla").rpc("review_appeal_witness_statement",{v,result,notes});
 if(error)redirect("/official/land/appeal-witnesses?status=failed");
 revalidatePath("/official/land/appeal-witnesses");revalidatePath("/community/services/appeal-witnesses");redirect("/official/land/appeal-witnesses?status=saved");
}

export async function recordAttendance(f:FormData){
 const access=await verifyOfficialAccess();if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official-access");
 const v=String(f.get("id")??""),a=String(f.get("attendance")??""),n=String(f.get("notes")??"").trim(),c=String(f.get("conflict")??""),rn=String(f.get("resolution")??"").trim();
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)||!["present","absent","excused"].includes(a)||!["none","pending","resolved"].includes(c)||n.length<10||n.length>2000||rn.length>2000)redirect("/official/land/appeal-witnesses?status=failed");
 const db=await createClient();const {error}=await db.schema("makgotla").rpc("record_appeal_witness_attendance",{v,a,n,c,rn});
 if(error)redirect("/official/land/appeal-witnesses?status=failed");
 revalidatePath("/official/land/appeal-witnesses");redirect("/official/land/appeal-witnesses?status=saved");
}
