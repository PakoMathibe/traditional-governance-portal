"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

export async function uploadSuccessionAttachment(formData:FormData) {
 const access=await verifyOfficialAccess();
 if(access.status==="unauthenticated") redirect("/official-access");
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin") redirect("/official?error=unauthorised");
 function fail():never { return redirect("/official/land?status=attachment-failed"); }
 const evidenceId=String(formData.get("evidenceId")??"");
 const file=formData.get("file");
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(evidenceId)||!(file instanceof File)||file.size<1||file.size>900000) fail();
 const types:Record<string,string>={"application/pdf":"pdf","image/jpeg":"jpg","image/png":"png"};
 const ext=types[file.type]; if(!ext) fail();
 const bytes=new Uint8Array(await file.arrayBuffer());
 const valid=file.type==="application/pdf"?String.fromCharCode(...bytes.slice(0,5))==="%PDF-":file.type==="image/png"?[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v):bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
 if(!valid) fail();
 const db=await createClient();
 const {data:e,error:lookup}=await db.schema("makgotla").from("land_succession_evidence").select("id").eq("id",evidenceId).eq("authority_id",access.membership.authority_id).eq("review_status","pending").maybeSingle();
 if(lookup||!e) fail();
 const path="succession/"+access.membership.authority_id+"/"+evidenceId+"/"+crypto.randomUUID()+"."+ext;
 const {data:attachment,error}=await db.schema("makgotla").from("land_succession_attachments").insert({authority_id:access.membership.authority_id,evidence_id:evidenceId,storage_path:path,original_file_name:file.name.slice(0,200),mime_type:file.type,size_bytes:file.size,uploaded_by:access.user.id}).select("id").single();
 if(error||!attachment) fail();
 const {error:uploadError}=await db.storage.from("makgotla-land-evidence").upload(path,bytes,{contentType:file.type,upsert:false});
 if(uploadError) fail();
 const {data:finished,error:finishError}=await db.schema("makgotla").from("land_succession_attachments").update({upload_status:"available",sha256:Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),value=>value.toString(16).padStart(2,"0")).join(""),integrity_recorded_at:new Date().toISOString()}).eq("id",attachment.id).eq("upload_status","pending").select("id").maybeSingle();
 if(finishError||!finished) fail();
 redirect("/official/land?status=attachment-saved");
}
