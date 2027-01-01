"use server";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
import {createClient} from "@/lib/supabase/server";
const path="/official/meetings/pack/distribution/escalation";
export async function escalationAction(f:FormData){
 const a=await verifyOfficialAccess();
 if(a.status!=="authorised"||a.membership.role_code!=="authority_admin")redirect("/official?error=unauthorised");
 const id=String(f.get("edition")??"");
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))redirect("/official/meetings/pack/distribution");
 const db=(await createClient()).schema("makgotla");
 let error:unknown=null;
 if(f.get("operation")==="automation"){const result=await db.rpc("set_pack_automation",{p_id:id,p_enabled:f.get("enabled")==="on"});error=result.error;}
 else if(f.get("operation")==="run"){const result=await db.rpc("run_pack_escalation",{p_id:id});error=result.error;}
 else {
 const date=String(f.get("deadline")??"");
 const recipients=String(f.get("recipients")??"").split(/[\\s,;]+/).filter(Boolean);
 const hours=Number(f.get("hours"));
 if(!/^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}$/.test(date)||!Number.isInteger(hours)||recipients.some(x=>!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x)))redirect(path+"?edition="+id+"&status=failed");
 const result=await db.rpc("configure_pack_escalation",{p_id:id,p_deadline:date+":00+02:00",p_hours:hours,p_enabled:f.get("enabled")==="on",p_recipients:recipients});error=result.error;
 }
 revalidatePath(path);redirect(path+"?edition="+id+"&status="+(error?"failed":"ok"));
}
