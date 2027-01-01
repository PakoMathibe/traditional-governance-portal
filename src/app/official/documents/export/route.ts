import {createClient} from "@/lib/supabase/server";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
import {parseRegisterFilters} from "../filters";
export const dynamic="force-dynamic";
function cell(value:unknown) {
 let s=String(value??"");
 if(/^[\\s]*[=+@-]/.test(s)||/^[\\t\\r\\n]/.test(s))s="'"+s;
 return '"'+s.replace(/"/g,'""')+'"';
}
export async function GET(request:Request) {
 const a=await verifyOfficialAccess();
 if(a.status!=="authorised"||a.membership.role_code!=="authority_admin")return new Response("Forbidden",{status:403});
 const f=parseRegisterFilters(Object.fromEntries(new URL(request.url).searchParams));
 const db=await createClient(), authority=a.membership.authority_id;
 const rows:unknown[][]=[];
 const limit=5000;
 for(let start=0;start<=limit;start+=250){
  let q=db.schema("makgotla").from("governance_documents").select("title,reference_number,category,document_status,version_number,original_file_name,effective_date,created_at,body_id").eq("authority_id",authority);
  if(f.q)q=q.or(`title.ilike.%${f.q}%,reference_number.ilike.%${f.q}%,original_file_name.ilike.%${f.q}%`);
  if(f.category)q=q.eq("category",f.category);
  if(f.status)q=q.eq("document_status",f.status);
  if(f.body)q=q.eq("body_id",f.body);
  const {data,error}=await q.order("created_at",{ascending:false}).order("id",{ascending:false}).range(start,start+249);
  if(error||!data)return new Response("Export could not be completed",{status:500});
  if(rows.length+data.length>limit)return new Response("More than 5,000 records match. Narrow the filters before exporting.",{status:413});
  for(const d of data)rows.push([d.title,d.reference_number,d.category,d.document_status,d.version_number,d.original_file_name,d.effective_date,d.created_at,d.body_id]);
  if(data.length<250)break;
 }
 const csv=[["Title","Reference","Category","Status","Version","Filename","Effective date","Registered at","Governance body ID"],...rows].map(r=>r.map(cell).join(",")).join("\r\n");
 return new Response("\uFEFF"+csv,{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":'attachment; filename="governance-register.csv"',"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
}
