import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type SelfLink = { authority_id: string; person_id: string };
type ProofApplication = {
  id: string;
  authority_id: string;
  applicant_person_id: string;
  application_number: string;
  status: string;
  certificate_number: string | null;
  issued_at: string | null;
  certificate_valid_until: string | null;
};
type LandApplication = {
  id: string;
  authority_id: string;
  applicant_person_id: string;
  application_number: string;
};
type LandDocument = {
  id: string;
  authority_id: string;
  application_id: string;
  document_category: string;
  original_file_name: string;
  storage_path: string;
  mime_type: string;
  size_bytes: number | string;
  uploaded_at: string;
  upload_status: string;
  document_status: string;
  public_review_note: string | null;
};
type Authority = { id: string; name: string };

function dateLabel(value: string) {
  return new Date(value).toLocaleDateString("en-ZA", {
    timeZone: "Africa/Johannesburg",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
function readable(value: string) {
  return value.replaceAll("_", " ");
}
function sizeLabel(value: number | string) {
  const bytes = Number(value);
  return Number.isFinite(bytes) ? (bytes / 1024 / 1024).toFixed(2) + " MB" : "File size unavailable";
}

export default async function CommunityDocumentsPage() {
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

  let proofApplications: ProofApplication[] = [];
  let landApplications: LandApplication[] = [];
  let documents: LandDocument[] = [];
  let authorities: Authority[] = [];
  const signedUrls: Record<string, string> = {};
  let loadError = Boolean(linkError);

  if (personIds.length) {
    const [proofResult, landResult, authorityResult] = await Promise.all([
      supabase.schema("makgotla").from("proof_of_residence_applications")
        .select("id,authority_id,applicant_person_id,application_number,status,certificate_number,issued_at,certificate_valid_until")
        .in("applicant_person_id", personIds)
        .order("submitted_at", { ascending: false })
        .limit(250),
      supabase.schema("makgotla").from("land_applications")
        .select("id,authority_id,applicant_person_id,application_number")
        .in("applicant_person_id", personIds)
        .order("submitted_at", { ascending: false })
        .limit(250),
      supabase.schema("makgotla").from("traditional_authorities").select("id,name").in("id", authorityIds),
    ]);

    proofApplications = ((proofResult.data ?? []) as ProofApplication[]).filter((item) =>
      verifiedPairs.has(item.authority_id + ":" + item.applicant_person_id)
    );
    landApplications = ((landResult.data ?? []) as LandApplication[]).filter((item) =>
      verifiedPairs.has(item.authority_id + ":" + item.applicant_person_id)
    );
    authorities = (authorityResult.data ?? []) as Authority[];
    loadError = loadError || Boolean(proofResult.error || landResult.error || authorityResult.error);
  }

  const landApplicationIds = landApplications.map((item) => item.id);
  if (landApplicationIds.length) {
    const { data, error } = await supabase.schema("makgotla").from("land_application_documents")
      .select("id,authority_id,application_id,document_category,original_file_name,storage_path,mime_type,size_bytes,uploaded_at,upload_status,document_status,public_review_note")
      .in("application_id", landApplicationIds)
      .order("uploaded_at", { ascending: false })
      .limit(500);
    const applicationPairs = new Map(landApplications.map((item) => [item.id, item.authority_id + ":" + item.applicant_person_id]));
    documents = ((data ?? []) as LandDocument[]).filter((item) =>
      applicationPairs.has(item.application_id) &&
      applicationPairs.get(item.application_id) === item.authority_id + ":" +
        (landApplications.find((application) => application.id === item.application_id)?.applicant_person_id ?? "")
    );
    loadError = loadError || Boolean(error);

    const signedResults = await Promise.all(documents.filter((item) => item.upload_status === "available").map(async (item) => {
      const { data: signed, error: signedError } = await supabase.storage
        .from("makgotla-land-evidence")
        .createSignedUrl(item.storage_path, 300);
      return { id: item.id, signedUrl: signed?.signedUrl ?? null, failed: Boolean(signedError) };
    }));
    for (const result of signedResults) {
      if (result.signedUrl) signedUrls[result.id] = result.signedUrl;
    }
    loadError = loadError || signedResults.some((result) => result.failed);
  }

  const issuedCertificates = proofApplications.filter((item) =>
    item.status === "issued" && Boolean(item.certificate_number)
  );

  return (
    <main className="min-h-screen bg-[#f7f6f1] text-stone-800">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto max-w-5xl px-5 py-5 sm:px-8">
          <Link href="/community" className="text-sm font-semibold text-forest-800">← My Makgotla</Link>
          <p className="mt-3 text-xs font-semibold uppercase tracking-[0.16em] text-gold-700">Your official records</p>
          <h1 className="mt-1 text-2xl font-semibold text-forest-950">My documents</h1>
          <p className="mt-1 text-sm text-stone-500">Issued certificate records and private supporting files linked to your applications.</p>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-6 px-5 py-7 sm:px-8">
        {loadError ? (
          <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Some document information or secure file links could not be loaded. Refresh the page or open the relevant service to try again.
          </p>
        ) : null}

        {personIds.length === 0 ? (
          <section className="rounded-2xl border border-amber-200 bg-white p-6">
            <h2 className="font-semibold text-forest-950">No verified community identity is linked yet</h2>
            <p className="mt-2 text-sm leading-6 text-stone-600">Your official records become available after your authority verifies the link between your account and its person record.</p>
          </section>
        ) : (
          <>
            <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-semibold text-forest-950">Issued proof-of-residence certificates</h2>
                  <p className="mt-1 text-xs text-stone-500">Certificate references recorded by your traditional authority.</p>
                </div>
                <span className="rounded-full bg-cream-100 px-3 py-1 text-xs font-semibold text-stone-700">{issuedCertificates.length} issued</span>
              </div>
              {issuedCertificates.length === 0 ? (
                <p className="mt-4 rounded-xl bg-cream-50 p-4 text-sm text-stone-500">No issued proof-of-residence certificate is linked to your account.</p>
              ) : (
                <div className="mt-4 divide-y divide-stone-100">
                  {issuedCertificates.map((certificate) => (
                    <article key={certificate.id} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-forest-950">{certificate.certificate_number}</p>
                          <p className="mt-1 text-xs text-stone-500">
                            {authorities.find((authority) => authority.id === certificate.authority_id)?.name ?? "Traditional authority"}
                            {certificate.issued_at ? " · Issued " + dateLabel(certificate.issued_at) : ""}
                          </p>
                          {certificate.certificate_valid_until ? <p className="mt-1 text-xs text-stone-500">Valid until {dateLabel(certificate.certificate_valid_until)}</p> : null}
                          <p className="mt-2 text-xs text-stone-500">Application {certificate.application_number}</p>
                        </div>
                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">Issued</span>
                      </div>
                      <p className="mt-3 text-xs leading-5 text-stone-500">
                        The database currently stores the certificate reference and issue details, but not a certificate PDF file. Open the proof-of-residence service for the application record.
                      </p>
                      <Link href="/community/services/proof-of-residence" className="mt-2 inline-flex text-xs font-semibold text-forest-800 underline underline-offset-4">Open certificate application →</Link>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-semibold text-forest-950">Land / PTO supporting documents</h2>
                  <p className="mt-1 text-xs text-stone-500">Private files attached to your own land applications.</p>
                </div>
                <span className="rounded-full bg-cream-100 px-3 py-1 text-xs font-semibold text-stone-700">{documents.length} files</span>
              </div>
              {documents.length === 0 ? (
                <p className="mt-4 rounded-xl bg-cream-50 p-4 text-sm text-stone-500">No supporting files are linked to your land applications.</p>
              ) : (
                <div className="mt-4 divide-y divide-stone-100">
                  {documents.map((document) => {
                    const application = landApplications.find((item) => item.id === document.application_id);
                    return (
                      <article key={document.id} className="py-4 first:pt-0 last:pb-0">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="break-words text-sm font-semibold text-forest-950">{document.original_file_name}</p>
                            <p className="mt-1 text-xs text-stone-500">
                              {readable(document.document_category)} · {sizeLabel(document.size_bytes)} · {dateLabel(document.uploaded_at)}
                            </p>
                            <p className="mt-1 text-xs text-stone-500">Application {application?.application_number ?? "Record"}</p>
                          </div>
                          <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold capitalize text-stone-700">{readable(document.document_status)}</span>
                        </div>
                        {document.public_review_note ? <p className="mt-2 rounded-lg bg-cream-50 p-3 text-xs leading-5 text-stone-700">Authority feedback: {document.public_review_note}</p> : null}
                        {signedUrls[document.id] ? (
                          <a href={signedUrls[document.id]} target="_blank" rel="noreferrer" className="mt-3 inline-flex rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-forest-900 hover:bg-stone-50">
                            Open secure file
                          </a>
                        ) : (
                          <p className="mt-2 text-xs text-stone-500">This file is not currently available to open.</p>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        <section className="rounded-xl border border-stone-200 bg-white p-5">
          <h2 className="font-semibold text-forest-950">Other supporting records</h2>
          <p className="mt-1 text-sm leading-6 text-stone-600">
            Land transfer and succession evidence is shown in the relevant land service. Additional document types and downloadable certificate generation have not yet been connected to this document wallet.
          </p>
          <Link href="/community/services/land" className="mt-3 inline-flex text-sm font-semibold text-forest-800 underline underline-offset-4">Open land and PTO service →</Link>
        </section>
      </div>
    </main>
  );
}
