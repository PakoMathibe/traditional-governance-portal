import {verifyOfficialAccess} from "@/lib/auth/official-access";
import {createClient} from "@/lib/supabase/server";
import {csvCell} from "@/lib/meeting-pack-distribution-report";
export async function GET(req:Request){
 const a=await verifyOfficialAccess();
 if(a.status!=="authorised"||a.membership.role_code!=="authority_admin")return new Response("Forbidden",{status:403});
 const id=new URL(req.url).searchParams.get("edition")??"";
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return new Response("Invalid edition",{status:400});
 const db=(await createClient()).schema("makgotla"),authority=a.membership.authority_id;
 const pub=await db.from("governance_meeting_pack_publications").select("id").eq("authority_id",authority).eq("id",id).maybeSingle();
 if(pub.error||!pub.data)return new Response("Edition unavailable",{status:404});
 const lines=[["Attempt ID","Created at (UTC)","Recipient ID","Processing mode","Outstanding","Notification created"].map(csvCell).join(",")];
 for(let i=0;i<100000;i+=500){
 const {data,error}=await db.from("pack_escalation_history").select("id,created_at,recipient_id,processing_mode,outstanding_count,notification_created").eq("authority_id",authority).eq("publication_id",id).order("created_at",{ascending:false}).order("id",{ascending:false}).range(i,i+499);
 if(error||!data)return new Response("Export unavailable",{status:500});
 for(const x of data)lines.push([x.id,x.created_at,x.recipient_id,x.processing_mode,x.outstanding_count,x.notification_created].map(csvCell).join(","));
 if(data.length<500)return new Response(lines.join("\r\n"),{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":"attachment; filename=escalation-history.csv","Cache-Control":"private, no-store"}});
 }
 return new Response("Export too large",{status:413});
}
