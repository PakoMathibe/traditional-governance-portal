import {createClient} from "@/lib/supabase/server";
import {verifyOfficialAccess} from "@/lib/auth/official-access";
import {redirect} from "next/navigation";

export type OversightRange={from:string;to:string};
export async function oversightReport(range:OversightRange){
 const access=await verifyOfficialAccess();
 if(access.status!=="authorised"||access.membership.role_code!=="authority_admin")redirect("/official");
 const authority=access.membership.authority_id,db=await createClient(),s=db.schema("makgotla");
 const start=new Date(range.from+"T00:00:00+02:00").toISOString();
 const end=new Date(new Date(range.to+"T00:00:00+02:00").getTime()+86400000).toISOString();
 const [meetings,decisions,actions,documents,snapshots,acks,activity]=await Promise.all([
  s.from("governance_meetings").select("id,title,meeting_status,starts_at,quorum_required").eq("authority_id",authority).gte("starts_at",start).lt("starts_at",end).order("starts_at",{ascending:false}).limit(1000),
  s.from("governance_resolutions").select("id,title,resolution_status,decided_at").eq("authority_id",authority).not("decided_at","is",null).gte("decided_at",start).lt("decided_at",end).order("decided_at",{ascending:false}).limit(2000),
  s.from("governance_resolution_actions").select("id,title,action_status,due_date,created_at,verified_at").eq("authority_id",authority).gte("created_at",start).lt("created_at",end).order("created_at",{ascending:false}).limit(3000),
  s.from("governance_documents").select("id,title,document_status,created_at").eq("authority_id",authority).gte("created_at",start).lt("created_at",end).order("created_at",{ascending:false}).limit(2000),
  s.from("document_compliance_snapshots").select("document_id,version_number,captured_at").eq("authority_id",authority).gte("captured_at",start).lt("captured_at",end).order("captured_at",{ascending:false}).limit(3000),
  s.from("document_acknowledgements").select("document_id,version_number,person_id,acknowledged_at").eq("authority_id",authority).gte("acknowledged_at",start).lt("acknowledged_at",end).order("acknowledged_at",{ascending:false}).limit(10000),
  s.from("audit_events").select("id,action,resource_type,outcome,occurred_at",{count:"exact"}).eq("authority_id",authority).gte("occurred_at",start).lt("occurred_at",end).order("occurred_at",{ascending:false}).limit(15)
 ]);
 const errors=[meetings,decisions,actions,documents,snapshots,acks,activity].filter(x=>x.error);
 if(errors.length)throw new Error("Unable to load the authority oversight report");
 const meetingRows=meetings.data??[],meetingIds=meetingRows.map(x=>x.id);
 const attendance=meetingIds.length?await s.from("governance_meeting_attendance").select("meeting_id,attendance_status").eq("authority_id",authority).in("meeting_id",meetingIds).limit(20000):{data:[],error:null};
 if(attendance.error)throw new Error("Unable to load meeting attendance");
 const attendanceByMeeting=new Map<string,{present:number;recorded:number}>();
 for(const row of attendance.data??[]){const item=attendanceByMeeting.get(row.meeting_id)??{present:0,recorded:0};item.recorded++;if(row.attendance_status==="present")item.present++;attendanceByMeeting.set(row.meeting_id,item);}
 const meetingSummary=meetingRows.map(m=>{const a=attendanceByMeeting.get(m.id)??{present:0,recorded:0};return {...m,present:a.present,attendanceRecorded:a.recorded,quorumMet:m.quorum_required===0?null:a.present>=m.quorum_required};});
 const actionRows=actions.data??[],today=new Date().toISOString().slice(0,10);
 const published=(documents.data??[]).filter(x=>x.document_status==="published").length;
 const mandatoryAcks=acks.data??[];
 return {
  range,meetings:meetingSummary,meetingCount:meetingRows.length,heldMeetings:meetingRows.filter(x=>x.meeting_status==="held").length,
  quorumMeasured:meetingSummary.filter(x=>x.quorumMet!==null).length,quorumMet:meetingSummary.filter(x=>x.quorumMet===true).length,
  resolutions:decisions.data??[],resolutionCount:(decisions.data??[]).length,
  actions:actionRows,actionCount:actionRows.length,overdueActions:actionRows.filter(x=>x.due_date&&x.due_date<today&&!["completed","cancelled"].includes(x.action_status)).length,
  verifiedActions:actionRows.filter(x=>x.verified_at).length,
  documentCount:(documents.data??[]).length,publishedDocuments:published,
  snapshots:snapshots.data??[],acknowledgements:mandatoryAcks,acknowledgementCount:mandatoryAcks.length,
  activity:activity.data??[],activityCount:activity.count??(activity.data??[]).length
 };
}
export function oversightCsvCell(value:unknown){let v=String(value??"");const first=v.trimStart()[0];if(first&&"=+-@".includes(first))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';}
