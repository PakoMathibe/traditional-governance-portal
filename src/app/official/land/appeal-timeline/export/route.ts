import { NextRequest } from "next/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { createClient } from "@/lib/supabase/server";

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const csv=(value:unknown)=>{const text=typeof value==="string"?value:JSON.stringify(value??"");return '"'+text.replaceAll('"','""')+'"';};

export async function GET(request:NextRequest) {
  const access=await verifyOfficialAccess();
  if(access.status!=="authorised"||access.membership.role_code!=="authority_admin") return new Response("Forbidden",{status:403});
  const appeal=request.nextUrl.searchParams.get("appeal");
  if(appeal&&!uuid.test(appeal)) return new Response("Invalid appeal reference",{status:400});
  const db=await createClient();
  const {data,error}=await db.schema("makgotla").rpc("appeal_lifecycle_timeline",{p_appeal_id:appeal||null});
  if(error) return new Response("Unable to export appeal timeline",{status:500});
  const rows=(data??[]) as Array<{appeal_id:string;event_at:string;event_type:string;actor_id:string|null;summary:string;details:unknown}>;
  const lines=[["appeal_id","event_at","event_type","actor_id","summary","details"].join(","),
    ...rows.map(row=>[row.appeal_id,row.event_at,row.event_type,row.actor_id??"",row.summary,row.details].map(csv).join(","))];
  return new Response("\uFEFF"+lines.join("\r\n"),{headers:{
    "Content-Type":"text/csv; charset=utf-8",
    "Content-Disposition":'attachment; filename="makgotla-appeal-timeline'+(appeal?"-"+appeal.slice(0,8):"")+'.csv"',
    "Cache-Control":"private, no-store"
  }});
}
