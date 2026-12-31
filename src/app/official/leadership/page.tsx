import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficialAccess } from "@/lib/auth/official-access";
import {
  closeOfficeVacancy, createOfficeAppointment, createOfficeType, createOfficeVacancy,
  reviewOfficeAppointment, updateOfficeType,
} from "./actions";

type Office = { id: string; code: string; title: string; office_category: string; description: string | null; allows_acting: boolean; is_active: boolean; sort_order: number };
type Person = { id: string; legal_first_name: string; legal_surname: string; person_status: string };
type Unit = { id: string; name: string; status: string; unit_type: string };
type Appointment = { id: string; office_type_id: string; governance_unit_id: string | null; person_id: string; appointment_kind: string; appointment_status: string; starts_at: string; ends_at: string | null; succeeds_appointment_id: string | null; appointment_basis: string | null; reference_number: string | null; notes: string | null; verified_at: string | null };
type Vacancy = { id: string; office_type_id: string; governance_unit_id: string | null; vacancy_status: string; opened_at: string; closed_at: string | null; filled_by_appointment_id: string | null; reason: string | null; notes: string | null };

const messages: Record<string, string> = {
  "office-created": "Office type created.",
  "office-updated": "Office type updated. Existing appointment history has been retained.",
  "appointment-created": "Appointment recorded as pending verification.",
  "appointment-verified": "Appointment verified and made active.",
  "appointment-disputed": "Appointment marked disputed. Verification has been cleared.",
  "appointment-ended": "Appointment ended. The historical record remains.",
  "appointment-withdrawn": "Pending appointment withdrawn.",
  "vacancy-created": "Vacancy opened and recorded.",
  "vacancy-closed": "Vacancy closed without recording a successful appointment.",
  "vacancy-filled": "Vacancy marked filled by the selected verified appointment.",
  "duplicate-office": "That office code is already in use in this authority.",
  "invalid-office": "Check the office code, title and category.",
  "invalid-appointment": "Choose an active person and office, and check the appointment details.",
  "acting-not-allowed": "This office type does not allow acting or interim appointments.",
  "invalid-unit": "Choose an active governance unit in this authority.",
  "invalid-predecessor": "The predecessor must be an ended appointment for the same office and scope, ending no later than the new appointment starts.",
  "invalid-review": "The requested appointment review action is invalid.",
  "invalid-state": "This appointment cannot be changed from its current state.",
  "already-closed": "This appointment is already ended or withdrawn.",
  "not-found": "The selected record was not found in this authority.",
  "invalid-vacancy": "Check the vacancy and closure date. Only open vacancies can be closed or filled.",
  "invalid-fill-appointment": "A vacancy can only be filled by a verified active appointment for the same office and governance scope.",
  "unavailable": "The request could not be completed. Refresh and try again.",
};

const fieldClass = "w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-800";
const labelClass = "mb-1.5 block text-sm font-medium text-stone-700";
const buttonClass = "rounded-lg bg-forest-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-forest-800";

export default async function TraditionalLeadershipPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const access = await verifyOfficialAccess();
  if (access.status === "unauthenticated") redirect("/official-access");
  if (access.status !== "authorised" || access.membership.role_code !== "authority_admin") redirect("/official?error=unauthorised");

  const supabase = await createClient();
  const authorityId = access.membership.authority_id;
  const [officesResult, appointmentsResult, vacanciesResult, peopleResult, unitsResult] = await Promise.all([
    supabase.schema("makgotla").from("traditional_office_types").select("id,code,title,office_category,description,allows_acting,is_active,sort_order").eq("authority_id", authorityId).order("sort_order").order("title").limit(500),
    supabase.schema("makgotla").from("traditional_office_appointments").select("id,office_type_id,governance_unit_id,person_id,appointment_kind,appointment_status,starts_at,ends_at,succeeds_appointment_id,appointment_basis,reference_number,notes,verified_at").eq("authority_id", authorityId).order("starts_at", { ascending: false }).limit(2000),
    supabase.schema("makgotla").from("traditional_office_vacancies").select("id,office_type_id,governance_unit_id,vacancy_status,opened_at,closed_at,filled_by_appointment_id,reason,notes").eq("authority_id", authorityId).order("opened_at", { ascending: false }).limit(1000),
    supabase.schema("makgotla").from("people").select("id,legal_first_name,legal_surname,person_status").eq("authority_id", authorityId).order("legal_surname").limit(2000),
    supabase.schema("makgotla").from("governance_units").select("id,name,status,unit_type").eq("authority_id", authorityId).order("name").limit(1000),
  ]);
  const offices = (officesResult.data ?? []) as Office[];
  const appointments = (appointmentsResult.data ?? []) as Appointment[];
  const vacancies = (vacanciesResult.data ?? []) as Vacancy[];
  const people = (peopleResult.data ?? []) as Person[];
  const units = (unitsResult.data ?? []) as Unit[];
  const officeById = new Map(offices.map((item) => [item.id, item]));
  const peopleById = new Map(people.map((item) => [item.id, item]));
  const unitById = new Map(units.map((item) => [item.id, item]));
  const appointmentById = new Map(appointments.map((item) => [item.id, item]));
  const params = await searchParams;
  const message = params.status ? messages[params.status] : undefined;
  const hasError = Boolean(officesResult.error || appointmentsResult.error || vacanciesResult.error || peopleResult.error || unitsResult.error);
  const activeOffices = offices.filter((item) => item.is_active);
  const activePeople = people.filter((item) => item.person_status === "active");
  const activeUnits = units.filter((item) => item.status === "active");
  const personName = (id: string) => {
    const person = peopleById.get(id);
    return person ? [person.legal_first_name, person.legal_surname].join(" ") : "Person record unavailable";
  };
  const officeName = (id: string) => officeById.get(id)?.title ?? "Office type unavailable";
  const unitName = (id: string | null) => id ? unitById.get(id)?.name ?? "Governance unit unavailable" : "Authority-wide";

  return (
    <main className="min-h-screen bg-[#f7f6f1]">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 px-5 py-5 sm:flex-row sm:items-center sm:px-8">
          <div>
            <Link href="/official" className="text-sm font-semibold text-forest-800 hover:text-forest-600">← Official workspace</Link>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-forest-950">Traditional leadership and offices</h1>
            <p className="mt-1 text-sm text-stone-500">Office catalogue, appointments, acting terms, vacancies and succession history</p>
          </div>
          <span className="w-fit rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">Authority administration</span>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-8 px-5 py-8 sm:px-8">
        {message ? <p role="status" className="rounded-lg border border-stone-200 bg-white px-4 py-3 text-sm text-stone-700">{message}</p> : null}
        {hasError ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">Some leadership records could not be loaded. Check database access policies and refresh.</p> : null}

        <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <article className="rounded-xl border border-stone-200 bg-white p-5"><p className="text-xs uppercase tracking-wider text-stone-500">Office types</p><p className="mt-2 text-3xl font-semibold text-forest-950">{offices.length}</p><p className="mt-1 text-xs text-stone-500">{activeOffices.length} active</p></article>
          <article className="rounded-xl border border-stone-200 bg-white p-5"><p className="text-xs uppercase tracking-wider text-stone-500">Appointments</p><p className="mt-2 text-3xl font-semibold text-forest-950">{appointments.length}</p><p className="mt-1 text-xs text-stone-500">{appointments.filter((item) => item.appointment_status === "pending").length} awaiting verification</p></article>
          <article className="rounded-xl border border-stone-200 bg-white p-5"><p className="text-xs uppercase tracking-wider text-stone-500">Current verified</p><p className="mt-2 text-3xl font-semibold text-forest-950">{appointments.filter((item) => item.appointment_status === "active" && item.verified_at).length}</p><p className="mt-1 text-xs text-stone-500">Active appointment records</p></article>
          <article className="rounded-xl border border-stone-200 bg-white p-5"><p className="text-xs uppercase tracking-wider text-stone-500">Open vacancies</p><p className="mt-2 text-3xl font-semibold text-forest-950">{vacancies.filter((item) => item.vacancy_status === "open").length}</p><p className="mt-1 text-xs text-stone-500">Recorded office vacancies</p></article>
        </section>

        <section className="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-forest-950">Create an office type</h2>
            <p className="mt-1 text-sm leading-6 text-stone-500">Configure titles used by this authority. Examples may include Kgosi, Senior Traditional Leader, Headman, Headwoman, council member or committee office-bearer. These are labels, not imposed legal classifications.</p>
            <form action={createOfficeType} className="mt-5 space-y-4">
              <div><label className={labelClass} htmlFor="officeCode">Unique code *</label><input id="officeCode" name="code" required minLength={2} maxLength={64} pattern="[a-z][a-z0-9_]+" className={fieldClass} placeholder="kgosi" /></div>
              <div><label className={labelClass} htmlFor="officeTitle">Office title *</label><input id="officeTitle" name="title" required minLength={2} maxLength={120} className={fieldClass} placeholder="Kgosi" /></div>
              <div><label className={labelClass} htmlFor="officeCategory">Category *</label><input id="officeCategory" name="category" required minLength={2} maxLength={80} className={fieldClass} placeholder="traditional_leadership" /></div>
              <div><label className={labelClass} htmlFor="officeDescription">Description</label><textarea id="officeDescription" name="description" rows={2} maxLength={2000} className={fieldClass} /></div>
              <label className="flex items-center gap-2 text-sm text-stone-700"><input type="checkbox" name="allowsActing" defaultChecked className="rounded border-stone-300" /> Allows acting or interim appointments</label>
              <button className={buttonClass}>Create office type</button>
            </form>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-forest-950">Office catalogue</h2>
            <p className="mt-1 text-sm text-stone-500">{offices.length} office types · inactive records remain available for historical appointments</p>
            {offices.length === 0 ? <p className="mt-6 rounded-lg bg-stone-50 p-5 text-sm text-stone-500">No office types configured. Create the first office type to begin.</p> : <div className="mt-4 space-y-3">{offices.map((office) => <details key={office.id} className="rounded-xl border border-stone-200 p-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3"><span><span className="block text-sm font-semibold text-forest-950">{office.title}</span><span className="mt-1 block text-xs text-stone-500">{office.code} · {office.office_category}</span></span><span className={`rounded-full px-2.5 py-1 text-xs ${office.is_active ? "bg-emerald-50 text-emerald-800" : "bg-stone-100 text-stone-600"}`}>{office.is_active ? "Active" : "Inactive"}</span></summary>
              <form action={updateOfficeType} className="mt-4 grid gap-3 border-t border-stone-100 pt-4 sm:grid-cols-2">
                <input type="hidden" name="officeId" value={office.id} />
                <div><label className={labelClass}>Title</label><input name="title" required minLength={2} maxLength={120} defaultValue={office.title} className={fieldClass} /></div>
                <div><label className={labelClass}>Category</label><input name="category" required minLength={2} maxLength={80} defaultValue={office.office_category} className={fieldClass} /></div>
                <div className="sm:col-span-2"><label className={labelClass}>Description</label><textarea name="description" rows={2} maxLength={2000} defaultValue={office.description ?? ""} className={fieldClass} /></div>
                <label className="flex items-center gap-2 text-sm text-stone-700"><input type="checkbox" name="allowsActing" defaultChecked={office.allows_acting} className="rounded border-stone-300" /> Allows acting appointments</label>
                <label className="flex items-center gap-2 text-sm text-stone-700"><input type="checkbox" name="isActive" defaultChecked={office.is_active} className="rounded border-stone-300" /> Active for new appointments</label>
                <div className="sm:col-span-2"><button className={buttonClass}>Save office type</button></div>
              </form>
            </details>)}</div>}
          </div>
        </section>

        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-forest-950">Record a traditional office appointment</h2>
          <p className="mt-1 text-sm leading-6 text-stone-500">New appointments begin pending. An authorised administrator must verify the record before it becomes active. A customary office appointment does not create a login or grant system permissions.</p>
          {activeOffices.length && activePeople.length ? <form action={createOfficeAppointment} className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div><label className={labelClass} htmlFor="appointmentOffice">Office *</label><select id="appointmentOffice" name="officeTypeId" required className={fieldClass}><option value="">Choose office</option>{activeOffices.map((office) => <option key={office.id} value={office.id}>{office.title}</option>)}</select></div>
            <div><label className={labelClass} htmlFor="appointmentPerson">Person *</label><select id="appointmentPerson" name="personId" required className={fieldClass}><option value="">Choose person</option>{activePeople.map((person) => <option key={person.id} value={person.id}>{person.legal_first_name} {person.legal_surname}</option>)}</select></div>
            <div><label className={labelClass} htmlFor="appointmentUnit">Governance scope</label><select id="appointmentUnit" name="unitId" className={fieldClass}><option value="">Authority-wide</option>{activeUnits.map((unit) => <option key={unit.id} value={unit.id}>{unit.name} · {unit.unit_type.replaceAll("_", " ")}</option>)}</select></div>
            <div><label className={labelClass} htmlFor="appointmentKind">Appointment type *</label><select id="appointmentKind" name="kind" required className={fieldClass}><option value="substantive">Substantive</option><option value="acting">Acting</option><option value="interim">Interim</option></select></div>
            <div><label className={labelClass} htmlFor="appointmentStart">Start date *</label><input id="appointmentStart" name="startsAt" type="date" required className={fieldClass} /></div>
            <div><label className={labelClass} htmlFor="appointmentPredecessor">Predecessor</label><select id="appointmentPredecessor" name="predecessorId" className={fieldClass}><option value="">No predecessor recorded</option>{appointments.filter((item) => item.appointment_status === "ended").map((item) => <option key={item.id} value={item.id}>{officeName(item.office_type_id)} · {personName(item.person_id)} · ended {item.ends_at ?? "date unavailable"}</option>)}</select></div>
            <div><label className={labelClass} htmlFor="appointmentBasis">Appointment basis</label><input id="appointmentBasis" name="basis" maxLength={500} className={fieldClass} placeholder="Customary process, selection, election…" /></div>
            <div><label className={labelClass} htmlFor="appointmentReference">Reference number</label><input id="appointmentReference" name="reference" maxLength={120} className={fieldClass} /></div>
            <div className="sm:col-span-2 lg:col-span-3"><label className={labelClass} htmlFor="appointmentNotes">Notes</label><textarea id="appointmentNotes" name="notes" rows={2} maxLength={2000} className={fieldClass} /></div>
            <div className="sm:col-span-2 lg:col-span-3"><button className={buttonClass}>Record appointment</button></div>
          </form> : <p className="mt-5 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">Create an active office type and ensure the person register contains active people before recording appointments.</p>}
        </section>

        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-forest-950">Appointment register and history</h2>
          <p className="mt-1 text-sm text-stone-500">{appointments.length} records · latest 2,000</p>
          {appointments.length === 0 ? <p className="mt-6 py-8 text-center text-sm text-stone-500">No traditional office appointments recorded.</p> : <div className="mt-4 divide-y divide-stone-100">{appointments.map((appointment) => {
            const predecessor = appointment.succeeds_appointment_id ? appointmentById.get(appointment.succeeds_appointment_id) : undefined;
            return <article key={appointment.id} className="py-5">
              <div className="flex flex-col justify-between gap-3 lg:flex-row">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-forest-950">{personName(appointment.person_id)} <span className="font-normal text-stone-400">·</span> {officeName(appointment.office_type_id)}</p>
                  <p className="mt-1 text-xs text-stone-500">{unitName(appointment.governance_unit_id)} · {appointment.appointment_kind} · {appointment.starts_at}{appointment.ends_at ? ` to ${appointment.ends_at}` : ""}</p>
                  {predecessor ? <p className="mt-1 text-xs text-stone-500">Predecessor: {personName(predecessor.person_id)} · {officeName(predecessor.office_type_id)}</p> : null}
                  {appointment.appointment_basis ? <p className="mt-1 text-xs text-stone-500">Basis: {appointment.appointment_basis}</p> : null}
                  {appointment.reference_number ? <p className="mt-1 text-xs text-stone-500">Reference: {appointment.reference_number}</p> : null}
                  {appointment.notes ? <p className="mt-2 text-sm text-stone-600">{appointment.notes}</p> : null}
                </div>
                <div className="flex h-fit flex-wrap gap-2"><span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs capitalize text-stone-700">{appointment.appointment_status}</span><span className={`rounded-full px-2.5 py-1 text-xs ${appointment.verified_at ? "bg-blue-50 text-blue-800" : "bg-amber-50 text-amber-900"}`}>{appointment.verified_at ? "Verified" : "Unverified"}</span></div>
              </div>
              {!["ended", "withdrawn"].includes(appointment.appointment_status) ? <div className="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-3">
                {appointment.appointment_status === "pending" ? <form action={reviewOfficeAppointment}><input type="hidden" name="appointmentId" value={appointment.id}/><input type="hidden" name="reviewAction" value="verify"/><button className={buttonClass}>Verify appointment</button></form> : null}
                <form action={reviewOfficeAppointment}><input type="hidden" name="appointmentId" value={appointment.id}/><input type="hidden" name="reviewAction" value="dispute"/><button className="rounded-lg border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-900">Mark disputed</button></form>
                {appointment.appointment_status === "pending" ? <form action={reviewOfficeAppointment}><input type="hidden" name="appointmentId" value={appointment.id}/><input type="hidden" name="reviewAction" value="withdraw"/><button className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-700">Withdraw</button></form> : <form action={reviewOfficeAppointment}><input type="hidden" name="appointmentId" value={appointment.id}/><input type="hidden" name="reviewAction" value="end"/><button className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-700">End appointment</button></form>}
              </div> : null}
            </article>;
          })}</div>}
        </section>

        <section className="grid gap-6 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-forest-950">Open an office vacancy</h2>
            <p className="mt-1 text-sm text-stone-500">Record an office vacancy as a separate event, with a reason and effective date.</p>
            {activeOffices.length ? <form action={createOfficeVacancy} className="mt-5 space-y-4">
              <div><label className={labelClass} htmlFor="vacancyOffice">Office *</label><select id="vacancyOffice" name="officeTypeId" required className={fieldClass}><option value="">Choose office</option>{activeOffices.map((office) => <option key={office.id} value={office.id}>{office.title}</option>)}</select></div>
              <div><label className={labelClass} htmlFor="vacancyUnit">Governance scope</label><select id="vacancyUnit" name="unitId" className={fieldClass}><option value="">Authority-wide</option>{activeUnits.map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}</select></div>
              <div><label className={labelClass} htmlFor="vacancyDate">Vacancy date *</label><input id="vacancyDate" name="openedAt" type="date" required className={fieldClass}/></div>
              <div><label className={labelClass} htmlFor="vacancyReason">Reason</label><input id="vacancyReason" name="reason" maxLength={500} className={fieldClass} placeholder="Vacant, term concluded, resignation…" /></div>
              <div><label className={labelClass} htmlFor="vacancyNotes">Notes</label><textarea id="vacancyNotes" name="notes" rows={2} maxLength={2000} className={fieldClass}/></div>
              <button className={buttonClass}>Record vacancy</button>
            </form> : <p className="mt-4 text-sm text-stone-500">Create an office type first.</p>}
          </div>
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-forest-950">Vacancy register</h2>
            <p className="mt-1 text-sm text-stone-500">{vacancies.length} records · latest 1,000</p>
            {vacancies.length === 0 ? <p className="mt-6 py-8 text-center text-sm text-stone-500">No vacancies recorded.</p> : <div className="mt-4 space-y-3">{vacancies.map((vacancy) => <article key={vacancy.id} className="rounded-xl border border-stone-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold text-forest-950">{officeName(vacancy.office_type_id)} · {unitName(vacancy.governance_unit_id)}</p><span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs capitalize text-stone-700">{vacancy.vacancy_status}</span></div>
              <p className="mt-1 text-xs text-stone-500">Opened {vacancy.opened_at}{vacancy.closed_at ? ` · Closed ${vacancy.closed_at}` : ""}</p>
              {vacancy.reason ? <p className="mt-2 text-sm text-stone-600">{vacancy.reason}</p> : null}
              {vacancy.vacancy_status === "open" ? <form action={closeOfficeVacancy} className="mt-4 grid gap-3 border-t border-stone-100 pt-3 sm:grid-cols-2">
                <input type="hidden" name="vacancyId" value={vacancy.id}/>
                <div><label className={labelClass}>Closure date</label><input type="date" name="closeDate" required className={fieldClass}/></div>
                <div><label className={labelClass}>Verified appointment (optional)</label><select name="appointmentId" className={fieldClass}><option value="">Close without filling</option>{appointments.filter((item) => item.office_type_id === vacancy.office_type_id && item.governance_unit_id === vacancy.governance_unit_id && item.appointment_status === "active" && item.verified_at).map((item) => <option key={item.id} value={item.id}>{personName(item.person_id)} · {item.starts_at}</option>)}</select></div>
                <div className="flex flex-wrap gap-2 sm:col-span-2"><button name="mode" value="close" className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-700">Close vacancy</button><button name="mode" value="fill" className="rounded-lg bg-forest-950 px-3 py-2 text-xs font-semibold text-white">Mark filled</button></div>
              </form> : vacancy.filled_by_appointment_id ? <p className="mt-2 text-xs text-stone-500">Filled by: {appointmentById.get(vacancy.filled_by_appointment_id) ? personName(appointmentById.get(vacancy.filled_by_appointment_id)!.person_id) : "Appointment record"}</p> : null}
            </article>)}</div>}
          </div>
        </section>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950"><strong>Governance safeguard:</strong> Makgotla records the authority&apos;s entered office and appointment information. It does not decide who is customarily entitled to an office, determine legal recognition, resolve succession disputes or replace applicable customary and statutory processes. A customary office does not grant system access.</div>
        <p className="text-xs leading-6 text-stone-500">All records are authority-scoped, restricted to authority administrators, audited on insert/update and protected against deletion. Existing appointments remain in history when an office type is deactivated.</p>
      </div>
    </main>
  );
}
