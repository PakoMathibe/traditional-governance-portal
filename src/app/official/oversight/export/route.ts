import {NextRequest,NextResponse} from "next/server";
import {redirect} from "next/navigation";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
import {oversightReport,oversightCsvCell} from "../report";
export const dynamic="force-dynamic";
export async function GET(request:NextRequest){
 const access=await verifyOfficialAccess();if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official");
 const params=request.nextUrl.searchParams,from=params.get("from")??"",to=params.get("to")??"";
 if(!/^\\d{4}-\\d{2}-\\d{2}$/.test(from)||!/^\\d{4}-\\d{2}-\\d{2}$/.test(to)||from>to||new Date(to).getTime()-new Date(from).getTime()>366*86400000)return NextResponse.json({error:"Invalid reporting date range"},{status:400});
 const r=await oversightReport({from,to});
 const rows:(string|number)[][]=[["Section","Record","Status","Date","Metric","Value"]];
 for(const x of r.meetings)rows.push(["Meeting",x.title,x.meeting_status,x.starts_at,"Attendance / quorum",`${x.present} present; required ${x.quorum_required}; ${x.quorumMet===null?"not measured":x.quorumMet?"met":"not met"}`]);
 for(const x of r.resolutions)rows.push(["Resolution",x.title,x.resolution_status,x.decided_at??"","",""]);
 for(const x of r.actions)rows.push(["Resolution action",x.title,x.action_status,x.created_at,"Due date",x.due_date??""]);
 for(const x of r.snapshots)rows.push(["Document snapshot",x.document_id,"captured",x.captured_at,"Version",x.version_number]);
 for(const x of r.acknowledgements)rows.push(["Acknowledgement",x.document_id,"recorded",x.acknowledged_at,"Version",x.version_number]);
 for(const x of r.activity)rows.push(["Audit activity",x.resource_type,x.outcome,x.occurred_at,"Action",x.action]);
 const csv=rows.map(row=>row.map(oversightCsvCell).join(",")).join("\r\n");
 return new NextResponse(csv,{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":"attachment; filename=makgotla-governance-oversight.csv","Cache-Control":"private, no-store"}});
}
