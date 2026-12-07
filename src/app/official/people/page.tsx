import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import { createPerson } from "./actions";

type PersonRow = {
  id: string;
  person_number: string | null;
  legal_first_name: string;
  legal_middle_names: string | null;
  legal_surname: string;
  preferred_name: string | null;
  date_of_birth: string | null;
  person_status: string;
  created_at: string;
};

export default async function PeopleRegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const access = await verifyOfficialAccess();

  if (access.status === "unauthenticated") {
    redirect("/official-access");
  }

  if (
    access.status !== "authorised" ||
    access.membership.role_code !== "authority_admin"
  ) {
    redirect("/official?error=unauthorised");
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .schema("makgotla")
    .from("people")
    .select(
      "id, person_number, legal_first_name, legal_middle_names, legal_surname, preferred_name, date_of_birth, person_status, created_at"
    )
    .eq("authority_id", access.membership.authority_id)
    .order("created_at", { ascending: false })
    .limit(100);

  const people = (data ?? []) as PersonRow[];
  const params = await searchParams;

  return (
    <main className="min-h-screen bg-[#f7f6f1]">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <div>
            <Link href="/official" className="text-sm font-semibold text-forest-800 hover:text-forest-600">
              ← Governance workspace
            </Link>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-forest-950">
              People register
            </h1>
            <p className="mt-1 text-sm text-stone-500">
              Create and maintain individual community person records
            </p>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
            Authority administrator
          </span>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-7 px-5 py-8 sm:px-8 lg:grid-cols-[380px_minmax(0,1fr)]">
        <section className="h-fit rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-forest-950">Add a person</h2>
          <p className="mt-1 text-sm leading-6 text-stone-500">
            A person record exists independently of an online login account.
          </p>

          {params.status === "created" ? (
            <p role="status" className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
              Person record created.
            </p>
          ) : null}
          {params.status === "error" ? (
            <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
              The record could not be created. Check the details and try again.
            </p>
          ) : null}

          <form action={createPerson} className="mt-5 space-y-4">
            <div>
              <label htmlFor="legalFirstName" className="mb-1.5 block text-sm font-medium text-stone-700">
                Legal first name *
              </label>
              <input id="legalFirstName" name="legalFirstName" required maxLength={100} autoComplete="given-name"
                className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10" />
            </div>
            <div>
              <label htmlFor="legalMiddleNames" className="mb-1.5 block text-sm font-medium text-stone-700">
                Middle names
              </label>
              <input id="legalMiddleNames" name="legalMiddleNames" maxLength={200} autoComplete="additional-name"
                className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10" />
            </div>
            <div>
              <label htmlFor="legalSurname" className="mb-1.5 block text-sm font-medium text-stone-700">
                Legal surname *
              </label>
              <input id="legalSurname" name="legalSurname" required maxLength={100} autoComplete="family-name"
                className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10" />
            </div>
            <div>
              <label htmlFor="preferredName" className="mb-1.5 block text-sm font-medium text-stone-700">
                Preferred name
              </label>
              <input id="preferredName" name="preferredName" maxLength={100}
                className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10" />
            </div>
            <div>
              <label htmlFor="personNumber" className="mb-1.5 block text-sm font-medium text-stone-700">
                Authority person number
              </label>
              <input id="personNumber" name="personNumber" maxLength={64}
                className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10" />
            </div>
            <div>
              <label htmlFor="dateOfBirth" className="mb-1.5 block text-sm font-medium text-stone-700">
                Date of birth
              </label>
              <input id="dateOfBirth" name="dateOfBirth" type="date"
                className="w-full rounded-lg border border-stone-300 px-3 py-2.5 text-sm outline-none focus:border-forest-700 focus:ring-2 focus:ring-forest-700/10" />
            </div>
            <button type="submit"
              className="w-full rounded-lg bg-forest-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-forest-800 focus:outline-none focus:ring-2 focus:ring-forest-700 focus:ring-offset-2">
              Create person record
            </button>
          </form>
          <p className="mt-4 text-xs leading-5 text-stone-400">
            Login accounts, household membership and official appointments are managed separately.
          </p>
        </section>

        <section className="min-w-0 rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-2 border-b border-stone-100 px-6 py-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-semibold text-forest-950">Registered people</h2>
              <p className="mt-1 text-sm text-stone-500">
                Showing the latest {people.length} person records
              </p>
            </div>
            <span className="text-xs text-stone-400">Maximum 100 shown</span>
          </div>

          {error ? (
            <p role="alert" className="m-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">
              People records could not be loaded. Please refresh or contact the platform administrator.
            </p>
          ) : people.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="text-sm font-semibold text-stone-700">No people registered yet</p>
              <p className="mt-1 text-sm text-stone-500">
                Use the form to create the first person record for this authority.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Person</th>
                    <th className="px-4 py-3 font-semibold">Person number</th>
                    <th className="px-4 py-3 font-semibold">Date of birth</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {people.map((person) => (
                    <tr key={person.id} className="hover:bg-stone-50/70">
                      <td className="px-6 py-4">
                        <p className="font-medium text-stone-900">
                          {[person.legal_first_name, person.legal_middle_names, person.legal_surname].filter(Boolean).join(" ")}
                        </p>
                        {person.preferred_name ? (
                          <p className="mt-0.5 text-xs text-stone-500">
                            Preferred: {person.preferred_name}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-4 text-stone-600">{person.person_number ?? "—"}</td>
                      <td className="px-4 py-4 text-stone-600">
                        {person.date_of_birth
                          ? new Date(`${person.date_of_birth}T00:00:00`).toLocaleDateString("en-ZA")
                          : "—"}
                      </td>
                      <td className="px-4 py-4">
                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium capitalize text-emerald-800">
                          {person.person_status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
