"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
export async function implementationAction(form:FormData){
 const db=await createClient();
 const v=String(form.get("id")??""),n=String(form.get("note")??"");
 const {error}=form.get("mode")==="plan"
 ?await db.schema("makgotla").rpc("plan_appeal_implementation",{v,n})
 :await db.schema("makgotla").rpc("record_appeal_implementation",{v,n});
 revalidatePath("/official/land/appeal-implementation");
 redirect("/official/land/appeal-implementation?status="+(error?"error":"saved"));
}

export async function setImplementationDeadline(form:FormData){
 const id=String(form.get("id")??""),raw=String(form.get("due")??"");
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)||!/^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}$/.test(raw))redirect("/official/land/appeal-implementation?status=error");
 const due=new Date(raw+":00+02:00");if(!Number.isFinite(due.getTime())||due.getTime()<=Date.now())redirect("/official/land/appeal-implementation?status=error");
 const db=await createClient();const {error}=await db.schema("makgotla").rpc("set_appeal_implementation_deadline",{v:id,p_due_at:due.toISOString()});
 revalidatePath("/official/land/appeal-implementation");redirect("/official/land/appeal-implementation?status="+(error?"error":"saved"));
}
