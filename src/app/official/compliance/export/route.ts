import { complianceReport, csvCell } from "../report";
export const dynamic="force-dynamic";
export async function GET(){
 const {rows}=await complianceReport();
 const lines=[["Document","Reference","Version","Requirement","Verified people","Acknowledged","Outstanding","Completion percent"],...rows.map(d=>[d.title,d.reference_number,d.version_number,d.mandatory?"Mandatory":"Optional",d.audience,d.completed,d.mandatory?d.outstanding:"",d.percentage])];
 return new Response(lines.map(row=>row.map(csvCell).join(",")).join("\r\n"),{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":"attachment; filename=governance-compliance.csv","Cache-Control":"private, no-store"}});
}
