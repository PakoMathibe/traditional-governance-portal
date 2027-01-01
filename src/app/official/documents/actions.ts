"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";

const bucket = "makgotla-governance-records";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const mimeTypes = new Set(["application/pdf","application/vnd.openxmlformats-officedocument.wordprocessingml.document","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","image/jpeg","image/png"]);
async function admin() {
  const a = await verifyOfficialAccess();
  if (a.status === "unauthenticated") redirect("/official-access");
  if (a.status !== "authorised" || a.membership.role_code !== "authority_admin") redirect("/official?error=unauthorised");
  return a;
}
function go(status:string):never { redirect("/official/documents?status="+status); }
export async function uploadGovernanceDocument(form:FormData) {
  const a=await admin(), db=await createClient(), authority=a.membership.authority_id;
  const title=String(form.get("title")??"").trim(), category=String(form.get("category")??"");
  const reference=String(form.get("reference")??"").trim(), description=String(form.get("description")??"").trim();
  const effective=String(form.get("effectiveDate")??"").trim();
  const meeting=String(form.get("meetingId")??"").trim(), resolution=String(form.get("resolutionId")??"").trim(), body=String(form.get("bodyId")??"").trim();
  const file=form.get("file");
  const categories=["constitution","customary_instrument","policy","procedure","minutes","resolution","report","circular","other"];
  if(title.length<2||title.length>200||!categories.includes(category)||reference.length>100||description.length>4000||
    (effective&&!/^\d{4}-\d{2}-\d{2}$/.test(effective))||
    (meeting&&!uuid.test(meeting))||(resolution&&!uuid.test(resolution))||(body&&!uuid.test(body))||
    !(file instanceof File)||file.size<1||file.size>10485760||!mimeTypes.has(file.type)) go("invalid");
  for(const [table,id] of [["governance_meetings",meeting],["governance_resolutions",resolution],["governance_bodies",body]] as const) {
    if(!id) continue;
    const {data,error}=await db.schema("makgotla").from(table).select("id").eq("id",id).eq("authority_id",authority).maybeSingle();
    if(error||!data) go("invalid");
  }
  const id=crypto.randomUUID(), safeName=file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]+/g,"_").slice(-120)||"document";
  const path=authority+"/"+id+"/"+safeName;
  const {error:uploadError}=await db.storage.from(bucket).upload(path,file,{contentType:file.type,upsert:false});
  if(uploadError) go("error");
  const {error:insertError}=await db.schema("makgotla").from("governance_documents").insert({
    id,authority_id:authority,category,reference_number:reference||null,title,description:description||null,
    document_status:"draft",version_number:1,storage_path:path,original_file_name:file.name,
    mime_type:file.type,size_bytes:file.size,meeting_id:meeting||null,resolution_id:resolution||null,
    body_id:body||null,effective_date:effective||null,uploaded_by:a.user.id
  });
  if(insertError) { await db.storage.from(bucket).remove([path]); go("error"); }
  revalidatePath("/official/documents"); go("uploaded");
}
export async function changeDocumentStatus(form:FormData) {
  const a=await admin(),db=await createClient(),id=String(form.get("id")??""),next=String(form.get("next")??""),notes=String(form.get("notes")??"").trim();
  if(!uuid.test(id)||notes.length>1000||!["draft","submitted","approved","published","rejected","archived"].includes(next)) go("invalid");
  const {data:current,error:readError}=await db.schema("makgotla").from("governance_documents").select("document_status").eq("id",id).eq("authority_id",a.membership.authority_id).maybeSingle();
  if(readError||!current) go("error");
  const allowed:Record<string,string[]>={draft:["submitted"],submitted:["approved","rejected"],rejected:["draft"],approved:["published","archived"],published:["archived"],archived:[]};
  if(!allowed[current.document_status]?.includes(next)) go("invalid");
  if(next==="rejected"&&notes.length<5) go("invalid");
  const patch:Record<string,unknown>={document_status:next,updated_at:new Date().toISOString()};
  if(["approved","rejected"].includes(next)){patch.reviewed_by=a.user.id;patch.reviewed_at=new Date().toISOString();}
  if(["approved","rejected"].includes(next)) patch.review_notes=notes||null;
  const {error}=await db.schema("makgotla").from("governance_documents").update(patch).eq("id",id).eq("authority_id",a.membership.authority_id).eq("document_status",current.document_status);
  if(error) go("error");
  revalidatePath("/official/documents"); revalidatePath("/official/reviews");
  if(form.get("returnTo")==="reviews") redirect("/official/reviews?tab="+(next==="published"?"approved":next==="draft"?"rejected":"submitted")+"&status=updated");
  go("updated");
}

export async function submitDocumentVersion(form:FormData) {
  const a=await admin(), db=await createClient(), authority=a.membership.authority_id;
  const id=String(form.get("id")??""), expected=Number(form.get("version")), fileValue=form.get("file");
  const back=(status:string):never=>redirect("/official/documents/"+id+"?status="+status);
  if(!uuid.test(id)) go("invalid");
  if(!Number.isSafeInteger(expected)||expected<1) return back("invalid");
  if(!(fileValue instanceof File)) return back("invalid");
  const file:File=fileValue;
  if(file.size<1||file.size>10485760||!mimeTypes.has(file.type)) return back("invalid");
  const {data:current,error:readError}=await db.schema("makgotla").from("governance_documents").select("version_number,document_status").eq("id",id).eq("authority_id",authority).maybeSingle();
  if(readError||current===null) return back("error");
  if(current.version_number!==expected||!["approved","published"].includes(current.document_status)) back("stale");
  const safeName=file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]+/g,"_").slice(-120)||"document";
  const path=authority+"/"+id+"/"+crypto.randomUUID()+"_"+safeName;
  const {error:uploadError}=await db.storage.from(bucket).upload(path,file,{contentType:file.type,upsert:false});
  if(uploadError) back("error");
  const {data:updated,error}=await db.schema("makgotla").from("governance_documents").update({
    storage_path:path,original_file_name:file.name,mime_type:file.type,size_bytes:file.size,
    version_number:expected+1,document_status:"draft",reviewed_by:null,reviewed_at:null,review_notes:null,updated_at:new Date().toISOString()
  }).eq("id",id).eq("authority_id",authority).eq("version_number",expected).eq("document_status",current.document_status).select("id").maybeSingle();
  // A failed response may be ambiguous: never delete a file that might already be referenced.
  if(error||!updated) back("error");
  revalidatePath("/official/documents"); revalidatePath("/official/reviews"); revalidatePath("/official/documents/"+id);
  back("version-created");
}
