import { markDocumentNotificationRead } from "./document-actions";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { markCommunityNotificationRead, markWorkforceLeaveNotificationRead, markGovernanceWorkflowNotificationRead } from "./actions";

type SelfLink = { authority_id: string; person_id: string };
type Notification = {
  id: string;
  authority_id: string;
  person_id: string;
  hearing_id: string | null;
  participant_id: string | null;
  event_type: string;
  message: string;
  created_at: string;
  read_at: string | null;
};
type Authority = { id: string; name: string };
type WorkforceLeaveNotification = { id: string; authority_id: string; recipient_person_id: string; leave_request_id: string; event_type: string; title: string; message: string; created_at: string; read_at: string | null };

function dateLabel(value: string) {
  return new Date(value).toLocaleString("en-ZA", {
    timeZone: "Africa/Johannesburg",
    dateStyle: "medium",
    timeStyle: "short",
  });
}
function readable(value: string) {
  return value.replaceAll("_", " ");
}

export default async function CommunityNotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const { data: linkData, error: linkError } = await supabase.schema("makgotla")
    .from("person_account_links")
    .select("authority_id,person_id")
    .eq("user_id", user.id)
    .eq("link_type", "self")
    .eq("verification_status", "verified")
    .limit(100);
  const links = (linkData ?? []) as SelfLink[];
  const personIds = [...new Set(links.map((item) => item.person_id))];
  const authorityIds = [...new Set(links.map((item) => item.authority_id))];
  const verifiedPairs = new Set(links.map((item) => item.authority_id + ":" + item.person_id));

  let notifications: Notification[] = [];
  let workforceLeaveNotifications: WorkforceLeaveNotification[] = [];
  let authorities: Authority[] = [];
  let loadError = Boolean(linkError);

  if (personIds.length) {
    const [notificationResult, authorityResult, workforceLeaveResult] = await Promise.all([
      supabase.schema("makgotla").from("succession_notifications")
        .select("id,authority_id,person_id,hearing_id,participant_id,event_type,message,created_at,read_at")
        .in("person_id", personIds)
        .in("authority_id", authorityIds)
        .order("created_at", { ascending: false })
        .limit(100),
      supabase.schema("makgotla").from("traditional_authorities")
        .select("id,name").in("id", authorityIds),
      supabase.schema("makgotla").from("workforce_leave_notifications")
        .select("id,authority_id,recipient_person_id,leave_request_id,event_type,title,message,created_at,read_at")
        .in("recipient_person_id", personIds).in("authority_id", authorityIds)
        .order("created_at", { ascending: false }).limit(100),
    ]);
    notifications = ((notificationResult.data ?? []) as Notification[]).filter((item) =>
      verifiedPairs.has(item.authority_id + ":" + item.person_id)
    );
    authorities = (authorityResult.data ?? []) as Authority[];
    workforceLeaveNotifications = ((workforceLeaveResult.data ?? []) as WorkforceLeaveNotification[]).filter((item) =>
      verifiedPairs.has(item.authority_id + ":" + item.recipient_person_id)
    );
    loadError = loadError || Boolean(notificationResult.error || authorityResult.error || workforceLeaveResult.error);
  }

  const {data: announcementDeliveries, error: announcementError} = await supabase.schema("makgotla")
    .from("community_announcement_deliveries").select("announcement_id,read_at,community_announcements(id,title,kind,published_at)")
    .eq("user_id",user.id).limit(100);
  loadError = loadError || Boolean(announcementError);
  const announcements = (announcementDeliveries ?? []).flatMap(d => {
    const a = d.community_announcements as unknown as {id:string;title:string;kind:string;published_at:string}|null;
    return a ? [{...a,read_at:d.read_at}] : [];
  });
  const { data: governanceWorkflowData, error: governanceWorkflowError } = await supabase.schema("makgotla")
    .from("governance_workflow_notifications")
    .select("id,authority_id,person_id,source_type,source_id,event_type,title,message,created_at,read_at")
    .in("person_id", personIds).in("authority_id", authorityIds)
    .order("created_at", { ascending: false }).limit(100);
  const governanceWorkflowNotifications = (governanceWorkflowData ?? []).filter((item) =>
    verifiedPairs.has(item.authority_id + ":" + item.person_id)
  );
  loadError = loadError || Boolean(governanceWorkflowError);
  const {data: documentNotifications, error: documentError} = await supabase.schema("makgotla").rpc("my_document_notifications");
  loadError = loadError || Boolean(documentError);
  const params = await searchParams;
  const statusMessage = params.status === "read"
    ? "Notification marked as read."
    : params.status === "error"
      ? "That notification could not be updated. Refresh and try again."
      : null;
  const unreadCount = notifications.filter((item) => !item.read_at).length + workforceLeaveNotifications.filter((item) => !item.read_at).length + announcements.filter(item => !item.read_at).length + (documentNotifications ?? []).filter((item:{read_at:string|null}) => !item.read_at).length + governanceWorkflowNotifications.filter((item) => !item.read_at).length;
  const totalCount = notifications.length + workforceLeaveNotifications.length + announcements.length + (documentNotifications ?? []).length + governanceWorkflowNotifications.length;

  return (
    <main className="min-h-screen bg-[#f7f6f1] text-stone-800">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto max-w-5xl px-5 py-5 sm:px-8">
          <Link href="/community" className="text-sm font-semibold text-forest-800">← My Makgotla</Link>
          <p className="mt-3 text-xs font-semibold uppercase tracking-[0.16em] text-gold-700">Your updates</p>
          <h1 className="mt-1 text-2xl font-semibold text-forest-950">Notifications</h1>
          <p className="mt-1 text-sm text-stone-500">Governance, document, family and workforce updates sent to your verified community identity.</p>
          <Link href="/community/notifications/preferences" className="mt-3 inline-flex rounded-lg border border-stone-200 px-3 py-2 text-xs font-semibold text-forest-800 hover:bg-stone-50">Manage notification preferences →</Link>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-5 px-5 py-7 sm:px-8">
        <section className="rounded-xl border border-stone-200 bg-white p-4">
          <Link href="/community/announcements" className="font-semibold text-forest-800">Community announcements →</Link>
          {announcements.map(a=><p key={a.id} className="mt-2 text-sm"><Link href="/community/announcements" className="text-forest-800">{a.title}</Link> · {a.read_at ? "Read" : "Unread"}</p>)}
        </section>
        <section className="space-y-3 rounded-xl border bg-white p-5">
          <h2 className="font-semibold text-forest-950">Governance document notifications</h2>
          {(documentNotifications??[]).length===0&&<p className="text-sm">No current document notifications.</p>}
          {(documentNotifications??[]).map((n:{id:string;document_id:string;version_number:number;event_type:string;title:string;created_at:string;read_at:string|null})=><article key={n.id} className="space-y-2 border-t py-3">
            <h3 className="font-semibold">{n.event_type==="reminder"?"Acknowledgement reminder":"Document published"} · {n.title}</h3>
            <p className="text-sm">Version {n.version_number} · {dateLabel(n.created_at)} · {n.read_at?"Read":"Unread"}</p>
            <Link className="text-sm underline" href={"/community/library/"+n.document_id+"/acknowledge"}>Open document acknowledgement</Link>
            {!n.read_at&&<form action={markDocumentNotificationRead}><input type="hidden" name="id" value={n.id}/><button className="rounded border px-3 py-2 text-sm">Mark as read</button></form>}
          </article>)}
        </section>
        <section className="overflow-hidden rounded-xl border border-stone-200 bg-white">
          <div className="border-b border-stone-100 px-5 py-4"><h2 className="font-semibold text-forest-950">Workforce leave updates</h2><p className="mt-1 text-xs text-stone-500">Leave submissions, decisions and supervisor reminders.</p></div>
          {workforceLeaveNotifications.length === 0 ? <p className="p-5 text-sm text-stone-500">No workforce leave updates are linked to your verified identity.</p> : <div className="divide-y divide-stone-100">{workforceLeaveNotifications.map((item) => <article key={item.id} className="p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-forest-950">{item.title}</h3><span className={"rounded-full px-2.5 py-1 text-[11px] font-semibold " + (item.read_at ? "bg-stone-100 text-stone-600" : "bg-amber-100 text-amber-900")}>{item.read_at ? "Read" : "New"}</span></div><p className="mt-2 text-sm leading-6 text-stone-700">{item.message}</p><p className="mt-2 text-xs text-stone-500">{authorities.find((authority) => authority.id === item.authority_id)?.name ?? "Traditional authority"} · {dateLabel(item.created_at)}</p></div>{!item.read_at ? <form action={markWorkforceLeaveNotificationRead}><input type="hidden" name="notificationId" value={item.id}/><button className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-forest-900 hover:bg-stone-50">Mark as read</button></form> : null}</div><Link href={["supervisor_action_required","supervisor_reminder"].includes(item.event_type) ? "/community/workforce/approvals" : "/community/workforce/leave"} className="mt-3 inline-flex text-xs font-semibold text-forest-800 underline underline-offset-4">{["supervisor_action_required","supervisor_reminder"].includes(item.event_type) ? "Open team approvals →" : "Open my leave →"}</Link></article>)}</div>}
        </section>
        <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
          <div className="border-b border-stone-100 px-5 py-4"><h2 className="font-semibold text-forest-950">Governance workflow updates</h2><p className="mt-1 text-xs text-stone-500">Meeting invitations, RSVP responses, deadline reminders and changes, plus resolution action assignments and progress.</p></div>
          {governanceWorkflowNotifications.length === 0 ? <p className="p-5 text-sm text-stone-500">No meeting or resolution workflow updates are linked to your verified identity.</p> : <div className="divide-y divide-stone-100">
            {governanceWorkflowNotifications.map((item) => <article key={item.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-forest-950">{item.title}</h3><span className={"rounded-full px-2.5 py-1 text-[11px] font-semibold " + (item.read_at ? "bg-stone-100 text-stone-600" : "bg-amber-100 text-amber-900")}>{item.read_at ? "Read" : "New"}</span></div>
                <p className="mt-2 text-sm leading-6 text-stone-700">{item.message}</p><p className="mt-2 text-xs text-stone-500">{authorities.find((authority) => authority.id === item.authority_id)?.name ?? "Traditional authority"} · {dateLabel(item.created_at)}</p>
              </div>
              {!item.read_at ? <form action={markGovernanceWorkflowNotificationRead}><input type="hidden" name="notificationId" value={item.id}/><button className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-forest-900 hover:bg-stone-50">Mark as read</button></form> : null}</div>
              <Link href={item.event_type.startsWith("pack_") ? "/community/calendar/pack/"+item.source_id : item.event_type === "rsvp_response" ? "/official/meetings/invitations" : item.source_type === "meeting_invitation" || item.source_type === "meeting_update" ? "/community/calendar" : "/community"} className="mt-3 inline-flex text-xs font-semibold text-forest-800 underline underline-offset-4">{item.event_type.startsWith("pack_") ? "Open meeting pack →" : item.event_type === "rsvp_response" ? "Open meeting RSVP register →" : item.source_type === "meeting_invitation" || item.source_type === "meeting_update" ? "Open meeting calendar →" : "Open community portal →"}</Link>
            </article>)}
          </div>}
        </section>
        {statusMessage ? <p role={params.status === "error" ? "alert" : "status"} className="rounded-xl border border-stone-200 bg-white p-4 text-sm">{statusMessage}</p> : null}
        {loadError ? (
          <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Notifications could not be fully loaded. Refresh the page or contact your authority if the problem continues.
          </p>
        ) : null}

        <section className="grid gap-3 sm:grid-cols-2">
          <article className="rounded-xl border border-stone-200 bg-white p-5">
            <p className="text-xs text-stone-500">Unread notifications</p>
            <p className="mt-2 text-2xl font-semibold text-forest-950">{unreadCount}</p>
          </article>
          <article className="rounded-xl border border-stone-200 bg-white p-5">
            <p className="text-xs text-stone-500">Total notifications shown</p>
            <p className="mt-2 text-2xl font-semibold text-forest-950">{totalCount}</p>
          </article>
        </section>

        {personIds.length === 0 ? (
          <section className="rounded-2xl border border-amber-200 bg-white p-6">
            <h2 className="font-semibold text-forest-950">No verified community identity is linked yet</h2>
            <p className="mt-2 text-sm leading-6 text-stone-600">Notifications are addressed to verified person records. Your authority must verify your account link before member-specific updates can be displayed.</p>
          </section>
        ) : notifications.length === 0 ? (
          <section className="rounded-2xl border border-stone-200 bg-white p-6">
            <h2 className="font-semibold text-forest-950">You are all caught up</h2>
            <p className="mt-2 text-sm text-stone-600">There are no succession notifications linked to your verified records.</p>
          </section>
        ) : (
          <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
            <div className="divide-y divide-stone-100">
              {notifications.map((item) => (
                <article key={item.id} className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-semibold capitalize text-forest-950">{readable(item.event_type)}</h2>
                        <span className={"rounded-full px-2.5 py-1 text-[11px] font-semibold " + (item.read_at ? "bg-stone-100 text-stone-600" : "bg-amber-100 text-amber-900")}>
                          {item.read_at ? "Read" : "New"}
                        </span>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-stone-700">{item.message}</p>
                      <p className="mt-2 text-xs text-stone-500">
                        {(authorities.find((authority) => authority.id === item.authority_id)?.name ?? "Traditional authority")}
                        {" · "}{dateLabel(item.created_at)}
                      </p>
                    </div>
                    {!item.read_at ? (
                      <form action={markCommunityNotificationRead}>
                        <input type="hidden" name="notificationId" value={item.id} />
                        <button className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-forest-900 hover:bg-stone-50">
                          Mark as read
                        </button>
                      </form>
                    ) : null}
                  </div>
                  {item.participant_id ? (
                    <Link href="/community/services/family-participation" className="mt-3 inline-flex text-xs font-semibold text-forest-800 underline underline-offset-4">
                      Open family participation →
                    </Link>
                  ) : item.hearing_id ? (
                    <Link href="/community/services/succession-inbox" className="mt-3 inline-flex text-xs font-semibold text-forest-800 underline underline-offset-4">
                      Open succession updates →
                    </Link>
                  ) : null}
                </article>
              ))}
            </div>
          </section>
        )}

        <p className="text-xs leading-5 text-stone-500">
          Workforce leave reminders are generated daily for pending requests older than 48 hours, and are repeated no more than once every 72 hours while still pending. Notifications are in-app only; email and SMS delivery are not configured.
        </p>
      </div>
    </main>
  );
}
