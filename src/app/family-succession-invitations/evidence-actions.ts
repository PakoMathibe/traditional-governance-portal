"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function uploadFamilyObjectionEvidence(form: FormData) {
 const db = await createClient();
 const { data: { user } } = await db.auth.getUser();
 if (!user) redirect("/login");
 const responseId = String(form.get("response_id") ?? "");
 const file = form.get("file");
 if (!(file instanceof File) || file.size < 1 || file.size > 9_000_000) {
  redirect("/family-succession-invitations?status=upload-error");
 }
 const mime = file.type;
 const allowed = ["application/pdf", "image/jpeg", "image/png"];
 if (!allowed.includes(mime)) redirect("/family-succession-invitations?status=upload-error");
 const bytes = new Uint8Array(await file.arrayBuffer());
 const valid = mime === "application/pdf"
  ? String.fromCharCode(...bytes.slice(0, 5)) === "%PDF-"
  : mime === "image/png"
   ? [137,80,78,71,13,10,26,10].every((v,i) => bytes[i] === v)
   : bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
 if (!valid) redirect("/family-succession-invitations?status=upload-error");
 const digest = await crypto.subtle.digest("SHA-256", bytes);
 const sha256 = Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, "0")).join("");
 const { data: prepared, error: prepareError } = await db.schema("makgotla").rpc(
  "prepare_succession_family_attachment",
  { p_response_id: responseId, p_file_name: file.name.slice(0,200), p_mime_type: mime, p_size_bytes: file.size }
 );
 const item = Array.isArray(prepared) ? prepared[0] : prepared;
 if (prepareError || !item?.storage_path || !item?.attachment_id) {
  redirect("/family-succession-invitations?status=upload-error");
 }
 const { error: uploadError } = await db.storage.from("makgotla-land-evidence")
  .upload(item.storage_path, bytes, { contentType: mime, upsert: false });
 if (uploadError) {
  redirect("/family-succession-invitations?status=upload-error");
 }
 const { data: completed, error: completeError } = await db.schema("makgotla").rpc(
  "complete_succession_family_attachment", { p_attachment_id: item.attachment_id, p_sha256: sha256 }
 );
 if (completeError || completed !== true) {
  redirect("/family-succession-invitations?status=upload-error");
 }
 revalidatePath("/family-succession-invitations");
 redirect("/family-succession-invitations?status=upload-saved");
}
