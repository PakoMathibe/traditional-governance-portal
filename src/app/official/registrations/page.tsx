import Link from "next/link";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { reviewRegistration } from "./actions";

type RequestRow = {
  id: string;
  user_id: string;
  person_id: string | null;
  created_at: string;
  status: string;
};

type ProfileRow = {
  user_id: string;
  full_name: string;
  phone: string | null;
};

type PersonRow = {
  id: string;
  legal_first_name: string;
  legal_middle_names: string | null;
  legal_surname: string;
  date_of_birth: string | null;
};

const statusMessages: Record<string, string> = {
  approved: "The community membership was approved.",
  rejected: "The application was rejected.",
  "email-unverified": "The applicant must verify their email address before approval.",
  invalid: "Please check the review details and try again.",
  unavailable: "The application could not be reviewed. Refresh the page and try again.",
};

export default async function RegistrationQueuePage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const access = await verifyOfficialAccess();

  if (access.status === "unauthenticated") redirect("/official-access");
  if (access.status !== "authorised" || access.membership.role_code !== "authority_admin") {
    redirect("/official?error=unauthorised");
  }

  const admin = createAdminClient();
  const { data: requestData, error } = await admin
    .schema("makgotla")
    .from("community_registration_requests")
    .select("id, user_id, person_id, created_at, status")
    .eq("authority_id", access.membership.authority_id)
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .limit(100);

  const requests = (requestData ?? []) as RequestRow[];
  const userIds = [...new Set(requests.map((request) => request.user_id))];
  const personIds = [...new Set(requests.map((request) => request.person_id).filter((id): id is string => Boolean(id)))];

  const [{ data: profiles }, { data: people }] = await Promise.all([
    userIds.length
      ? admin.schema("makgotla").from("user_profiles").select("user_id, full_name, phone").in("user_id", userIds)
      : Promise.resolve({ data: [] as ProfileRow[] }),
    personIds.length
      ? admin.schema("makgotla").from("people").select("id, legal_first_name, legal_middle_names, legal_surname, date_of_birth").in("id", personIds)
      : Promise.resolve({ data: [] as PersonRow[] }),
  ]);

  const profileMap = new Map(((profiles ?? []) as ProfileRow[]).map((profile) => [profile.user_id, profile]));
  const peopleMap = new Map(((people ?? []) as PersonRow[]).map((person) => [person.id, person]));
  const params = await searchParams;

  return (
    <main className="min-h-screen bg-[#f7f6f1]">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
          <div>
            <Link href="/official" className="text-sm font-semibold text-forest-800 hover:text-forest-600">← Governance workspace</Link>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-forest-950">Community registration queue</h1>
            <p className="mt-1 text-sm text-stone-500">Review applicants for this traditional authority</p>
          </div>
          <span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900">{requests.length} pending</span>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        {params.status && statusMessages[params.status] ? (
          <p role="status" className="mb-6 rounded-lg border border-stone-200 bg-white px-4 py-3 text-sm text-stone-700">{statusMessages[params.status]}</p>
        ) : null}

        {error ? (
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">Registration applications could not be loaded.</p>
        ) : requests.length === 0 ? (
          <section className="rounded-2xl border border-stone-200 bg-white px-6 py-16 text-center">
            <h2 className="font-semibold text-forest-950">No pending applications</h2>
            <p className="mt-2 text-sm text-stone-500">New community registrations will appear here.</p>
          </section>
        ) : (
          <div className="space-y-5">
            {requests.map((request) => {
              const profile = profileMap.get(request.user_id);
              const person = request.person_id ? peopleMap.get(request.person_id) : undefined;
              const applicantName = person
                ? [person.legal_first_name, person.legal_middle_names, person.legal_surname].filter(Boolean).join(" ")
                : profile?.full_name ?? "Applicant details unavailable";

              return (
                <article key={request.id} className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div>
                      <h2 className="text-lg font-semibold text-forest-950">{applicantName}</h2>
                      <p className="mt-1 text-sm text-stone-500">{profile?.phone ?? "No mobile number recorded"}</p>
                      <p className="mt-1 text-xs text-stone-400">Submitted {new Date(request.created_at).toLocaleString("en-ZA")}</p>
                    </div>
                    <span className="w-fit rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900">Awaiting review</span>
                  </div>

                  <dl className="mt-5 grid gap-4 border-t border-stone-100 pt-5 sm:grid-cols-3">
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-stone-400">Date of birth</dt>
                      <dd className="mt-1 text-sm text-stone-700">{person?.date_of_birth ? new Date(`${person.date_of_birth}T00:00:00`).toLocaleDateString("en-ZA") : "Not supplied"}</dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-stone-400">Account verification</dt>
                      <dd className="mt-1 text-sm text-stone-700">Email verification required before approval</dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-stone-400">Person record</dt>
                      <dd className="mt-1 text-sm text-stone-700">{request.person_id ? "Created and awaiting verification" : "Legacy application without person record"}</dd>
                    </div>
                  </dl>

                  {request.person_id ? (
                    <form action={reviewRegistration} className="mt-5 border-t border-stone-100 pt-5">
                      <input type="hidden" name="requestId" value={request.id} />
                      <label htmlFor={`review-${request.id}`} className="block text-sm font-medium text-stone-700">Review notes (optional)</label>
                      <textarea id={`review-${request.id}`} name="reviewNotes" rows={2} maxLength={2000} className="mt-2 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10" placeholder="Record verification notes or reasons for rejection" />
                      <div className="mt-4 flex flex-wrap gap-3">
                        <button type="submit" name="decision" value="approved" className="rounded-lg bg-forest-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest-800">Approve membership</button>
                        <button type="submit" name="decision" value="rejected" className="rounded-lg border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50">Reject application</button>
                      </div>
                    </form>
                  ) : (
                    <p className="mt-5 border-t border-stone-100 pt-5 text-sm text-amber-800">This is an older application created before person records were linked. It requires manual reconciliation before it can be approved through this workflow.</p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
