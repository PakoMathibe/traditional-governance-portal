import {verifyOfficialAccess} from "@/lib/auth/official-access";
import {distributionReport,csvCell} from "@/lib/meeting-pack-distribution-report";
export async function GET(request:Request){
 const a=await verifyOfficialAccess();if(a.status!=="authorised"||a.membership.role_code!=="authority_admin")return new Response("Forbidden",{status:403});
 const q=new URL(request.url).searchParams,edition=q.get("edition");if(!edition)return new Response("Edition required",{status:400});
 try{const report=await distributionReport(a.membership.authority_id,edition);if(!report)return new Response("Edition not found",{status:404});
 const rows=report.rows.filter(r=>q.get("filter")!=="outstanding"||!r.complete);
 const lines=[["Edition","Meeting","Recipient ID","Last open (UTC)","Receipt (UTC)","Required papers","Acknowledged papers","Status"],...rows.map(r=>[report.pub.publication_number,report.pub.meeting_title,r.person,r.opened,r.receipt,report.required,r.papers,r.complete?"Complete":"Outstanding"])];
 return new Response("\ufeff"+lines.map(row=>row.map(csvCell).join(",")).join("\r\n"),{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":"attachment; filename=meeting-pack-distribution.csv","Cache-Control":"private, no-store"}});
 }catch{return new Response("Report could not be loaded",{status:500});}
}
