"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const field="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-800";
const label="mb-1.5 block text-sm font-medium text-stone-700";
const allowedMime=new Set(["application/pdf","image/jpeg","image/png"]);

export function EvidenceUploadForm({applicationId,requestOptions}:{applicationId:string;requestOptions:{id:string;label:string}[]}){
 const router=useRouter();
 const formRef=useRef<HTMLFormElement | null>(null);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const [error,setError]=useState("");
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();setBusy(true);setMessage("");setError("");
  try{
   const form=new FormData(event.currentTarget);
   const requestId=String(form.get("requestId")??"");
   const category=String(form.get("documentCategory")??"");
   const file=form.get("document");
   if(!(file instanceof File)||file.size<1||file.size>10*1024*1024||!allowedMime.has(file.type))throw new Error("Choose a PDF, JPG or PNG file up to 10 MB.");
   const signature=new Uint8Array(await file.slice(0,8).arrayBuffer());
   const validSignature=file.type==="application/pdf"
    ?signature[0]===0x25&&signature[1]===0x50&&signature[2]===0x44&&signature[3]===0x46&&signature[4]===0x2d
    :file.type==="image/png"
     ?signature[0]===0x89&&signature[1]===0x50&&signature[2]===0x4e&&signature[3]===0x47&&signature[4]===0x0d&&signature[5]===0x0a&&signature[6]===0x1a&&signature[7]===0x0a
     :signature[0]===0xff&&signature[1]===0xd8&&signature[2]===0xff;
   if(!validSignature)throw new Error("The selected file does not match its file type.");
   const supabase=createClient();
   const {data:{user},error:userError}=await supabase.auth.getUser();
   if(userError||!user)throw new Error("Please sign in again before uploading.");
   const {data:application,error:appError}=await supabase.schema("makgotla").from("land_applications")
    .select("id,authority_id,applicant_person_id").eq("id",applicationId).maybeSingle();
   if(appError||!application)throw new Error("The application could not be verified.");
   const {data:link,error:linkError}=await supabase.schema("makgotla").from("person_account_links")
    .select("id").eq("user_id",user.id).eq("authority_id",application.authority_id)
    .eq("person_id",application.applicant_person_id).eq("link_type","self")
    .eq("verification_status","verified").maybeSingle();
   if(linkError||!link)throw new Error("A verified applicant link is required.");
   if(requestId){
    const {data:request,error:requestError}=await supabase.schema("makgotla").from("land_application_information_requests")
     .select("id").eq("id",requestId).eq("application_id",applicationId)
     .eq("authority_id",application.authority_id).in("request_status",["open","responded"]).maybeSingle();
    if(requestError||!request)throw new Error("That information request is no longer open.");
   }
   const extension=file.type==="application/pdf"?"pdf":file.type==="image/jpeg"?"jpg":"png";
   const documentId=crypto.randomUUID();
   const path=application.authority_id+"/"+application.id+"/"+documentId+"."+extension;
   const {data:metadata,error:metadataError}=await supabase.schema("makgotla").from("land_application_documents").insert({
    authority_id:application.authority_id,application_id:application.id,
    information_request_id:requestId||null,document_category:category,
    original_file_name:file.name.slice(0,255),storage_path:path,mime_type:file.type,
    size_bytes:file.size,uploaded_by:user.id
   }).select("id").single();
   if(metadataError||!metadata)throw new Error("The document record could not be created.");
   const {error:uploadError}=await supabase.storage.from("makgotla-land-evidence").upload(path,file,{contentType:file.type,upsert:false});
   if(uploadError){
    await supabase.schema("makgotla").from("land_application_documents").update({upload_status:"upload_failed"}).eq("id",metadata.id);
    throw new Error("The file could not be uploaded. Please try again.");
   }
   const {error:completeError}=await supabase.schema("makgotla").from("land_application_documents")
    .update({upload_status:"available"}).eq("id",metadata.id).eq("uploaded_by",user.id);
   if(completeError)throw new Error("The file was uploaded but its record could not be finalised. Contact the authority.");
   formRef.current?.reset();setMessage("Your document was uploaded securely.");router.refresh();
  }catch(e){
   setError(e instanceof Error?e.message:"The upload failed. Please try again.");
  }finally{setBusy(false);}
 }
 return <form ref={formRef} onSubmit={submit} className="mt-3 grid gap-2 sm:grid-cols-2">
  <div><label className={label}>Document type</label><select name="documentCategory" required className={field}><option value="supporting_evidence">Supporting evidence</option><option value="residence">Residence evidence</option><option value="site_plan">Site plan</option><option value="consent">Consent</option><option value="identity_support">Identity support</option><option value="proof_of_payment">Proof of payment</option><option value="other">Other</option></select></div>
  <div><label className={label}>Related information request (optional)</label><select name="requestId" className={field}><option value="">General application evidence</option>{requestOptions.map(r=><option key={r.id} value={r.id}>{r.label}</option>)}</select></div>
  <div className="sm:col-span-2"><label className={label}>Choose file</label><input type="file" name="document" required accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" className={field}/></div>
  {error?<p role="alert" className="sm:col-span-2 text-xs text-red-700">{error}</p>:null}
  {message?<p role="status" className="sm:col-span-2 text-xs text-emerald-800">{message}</p>:null}
  <button disabled={busy} className="rounded-lg bg-forest-950 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60 sm:col-span-2">{busy?"Uploading…":"Upload document securely"}</button>
 </form>;
}
