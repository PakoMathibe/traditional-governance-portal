import Link from "next/link";

const services = [
  {
    number: "01",
    title: "Community records",
    description:
      "Manage household information, community profiles and authorised records.",
  },
  {
    number: "02",
    title: "Applications and services",
    description:
      "Submit, process and monitor community applications through structured workflows.",
  },
  {
    number: "03",
    title: "Traditional governance",
    description:
      "Support councils, villages, leadership structures and administrative operations.",
  },
  {
    number: "04",
    title: "Accountability",
    description:
      "Maintain transparent records, approvals, financial activity and audit trails.",
  },
];

function BrandMark() {
  return (
    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-900 text-gold-400">
      <svg
        viewBox="0 0 40 40"
        fill="none"
        className="h-7 w-7"
        aria-hidden="true"
      >
        <path
          d="M20 4 34 12v16L20 36 6 28V12L20 4Z"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path
          d="M20 11v18M11 16l9 5 9-5M11 25l9-5 9 5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

function AccessCard({
  href,
  audience,
  title,
  description,
  action,
  icon,
}: {
  href: string;
  audience: string;
  title: string;
  description: string;
  action: string;
  icon: "community" | "official";
}) {
  return (
    <Link
      href={href}
      className="group flex min-h-56 flex-col rounded-2xl border border-white/15 bg-white/[0.06] p-6 transition duration-200 hover:-translate-y-1 hover:border-gold-400/60 hover:bg-white/[0.10] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-400"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-gold-400">
          {icon === "community" ? (
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <circle cx="9" cy="8" r="3.5" />
              <path d="M2.5 20c.5-3.5 2.7-5.5 6.5-5.5s6 2 6.5 5.5M16 5.5a3.5 3.5 0 0 1 0 6.8M17 14.8c2.8.5 4.3 2.2 4.5 5.2" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6M8 10h.01M12 10h.01M16 10h.01" />
            </svg>
          )}
        </div>
        <span className="text-right text-[10px] font-semibold uppercase tracking-[0.16em] text-white/45">{audience}</span>
      </div>
      <h2 className="mt-7 text-xl font-semibold text-white">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-white/60">{description}</p>
      <div className="mt-auto flex items-center gap-2 pt-5 text-sm font-semibold text-gold-400">
        {action}
        <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span>
      </div>
    </Link>
  );
}

export default function HomePage() {
  return (
    <main className="min-h-screen bg-cream-50">
      <header className="border-b border-black/5 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-3">
            <BrandMark />
            <div>
              <p className="text-lg font-bold tracking-tight text-forest-950">
                Makgotla
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-stone-500">
                Governance platform
              </p>
            </div>
          </Link>

          <div className="hidden items-center gap-2 text-xs font-medium text-stone-500 sm:flex">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Digital community services
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden bg-forest-950">
        <div className="portal-grid absolute inset-0 opacity-70" />
        <div className="absolute -right-40 -top-40 h-[500px] w-[500px] rounded-full border border-white/[0.06]" />
        <div className="absolute -right-20 -top-20 h-[340px] w-[340px] rounded-full border border-white/[0.08]" />

        <div className="relative mx-auto grid max-w-7xl gap-12 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-gold-400/25 bg-gold-400/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-gold-400">
              <span className="h-1.5 w-1.5 rounded-full bg-gold-400" />
              Community and governance
            </div>

            <h1 className="mt-8 max-w-2xl text-4xl font-semibold leading-[1.13] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Connecting communities.
              <span className="block text-gold-400">
                Strengthening governance.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-white/65 sm:text-lg">
              A central digital platform supporting traditional
              administration, community services and the people they serve.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <span className="text-xs font-medium uppercase tracking-[0.12em] text-white/40">
                One platform
              </span>
              <span className="h-1 w-1 rounded-full bg-gold-400" />
              <span className="text-xs font-medium uppercase tracking-[0.12em] text-white/40">
                Connected services
              </span>
              <span className="h-1 w-1 rounded-full bg-gold-400" />
              <span className="text-xs font-medium uppercase tracking-[0.12em] text-white/40">
                Accountable administration
              </span>
            </div>
          </div>

          <div className="grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <AccessCard
              href="/login"
              audience="For community members"
              title="Community portal"
              description="Access household records, submit applications, request services and manage your documents."
              action="Community sign in"
              icon="community"
            />
            <AccessCard
              href="/official-access"
              audience="Restricted access"
              title="Governance administration"
              description="Secure workspace for authorised traditional authority administrators and governance officials."
              action="Official sign in"
              icon="official"
            />
import Link from "next/link";

const services = [
  {
    number: "01",
    title: "Community records",
    description:
      "Manage household information, community profiles and authorised records.",
  },
  {
    number: "02",
    title: "Applications and services",
    description:
      "Submit, process and monitor community applications through structured workflows.",
  },
  {
    number: "03",
    title: "Traditional governance",
    description:
      "Support councils, villages, leadership structures and administrative operations.",
  },
  {
    number: "04",
    title: "Accountability",
    description:
      "Maintain transparent records, approvals, financial activity and audit trails.",
  },
];

function BrandMark() {
  return (
    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-900 text-gold-400">
      <svg
        viewBox="0 0 40 40"
        fill="none"
        className="h-7 w-7"
        aria-hidden="true"
      >
        <path
          d="M20 4 34 12v16L20 36 6 28V12L20 4Z"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path
          d="M20 11v18M11 16l9 5 9-5M11 25l9-5 9 5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

function AccessCard({
  href,
  audience,
  title,
  description,
  action,
  icon,
}: {
  href: string;
  audience: string;
  title: string;
  description: string;
  action: string;
  icon: "community" | "official";
}) {
  return (
    <Link
      href={href}
      className="group flex min-h-56 flex-col rounded-2xl border border-white/15 bg-white/[0.06] p-6 transition duration-200 hover:-translate-y-1 hover:border-gold-400/60 hover:bg-white/[0.10] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-400"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-gold-400">
          {icon === "community" ? (
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <circle cx="9" cy="8" r="3.5" />
              <path d="M2.5 20c.5-3.5 2.7-5.5 6.5-5.5s6 2 6.5 5.5M16 5.5a3.5 3.5 0 0 1 0 6.8M17 14.8c2.8.5 4.3 2.2 4.5 5.2" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6M8 10h.01M12 10h.01M16 10h.01" />
            </svg>
          )}
        </div>
        <span className="text-right text-[10px] font-semibold uppercase tracking-[0.16em] text-white/45">{audience}</span>
      </div>
      <h2 className="mt-7 text-xl font-semibold text-white">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-white/60">{description}</p>
      <div className="mt-auto flex items-center gap-2 pt-5 text-sm font-semibold text-gold-400">
        {action}
        <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span>
      </div>
    </Link>
  );
}

export default function HomePage() {
  return (
    <main className="min-h-screen bg-cream-50">
      <header className="border-b border-black/5 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-3">
            <BrandMark />
            <div>
              <p className="text-lg font-bold tracking-tight text-forest-950">
                Makgotla
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-stone-500">
                Governance platform
              </p>
            </div>
          </Link>

          <div className="hidden items-center gap-2 text-xs font-medium text-stone-500 sm:flex">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Digital community services
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden bg-forest-950">
        <div className="portal-grid absolute inset-0 opacity-70" />
        <div className="absolute -right-40 -top-40 h-[500px] w-[500px] rounded-full border border-white/[0.06]" />
        <div className="absolute -right-20 -top-20 h-[340px] w-[340px] rounded-full border border-white/[0.08]" />

        <div className="relative mx-auto grid max-w-7xl gap-12 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-gold-400/25 bg-gold-400/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-gold-400">
              <span className="h-1.5 w-1.5 rounded-full bg-gold-400" />
              Community and governance
            </div>

            <h1 className="mt-8 max-w-2xl text-4xl font-semibold leading-[1.13] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Connecting communities.
              <span className="block text-gold-400">
                Strengthening governance.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-white/65 sm:text-lg">
              A central digital platform supporting traditional
              administration, community services and the people they serve.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <span className="text-xs font-medium uppercase tracking-[0.12em] text-white/40">
                One platform
              </span>
              <span className="h-1 w-1 rounded-full bg-gold-400" />
              <span className="text-xs font-medium uppercase tracking-[0.12em] text-white/40">
                Connected services
              </span>
              <span className="h-1 w-1 rounded-full bg-gold-400" />
              <span className="text-xs font-medium uppercase tracking-[0.12em] text-white/40">
                Accountable administration
              </span>
            </div>
          </div>

          <div className="grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <AccessCard
              href="/login"
              audience="For community members"
              title="Community portal"
              description="Access household records, submit applications, request services and manage your documents."
              action="Community sign in"
              icon="community"
            />
            <AccessCard
              href="/official-access"
              audience="Restricted access"
              title="Governance administration"
              description="Secure workspace for authorised traditional authority administrators and governance officials."
              action="Official sign in"
              icon="official"
            />

          </div>
          <p className="mt-4 text-center text-sm text-white/70">
            Need a residence certificate? <Link href="/community/services/proof-of-residence" className="font-semibold text-gold-300 underline underline-offset-4">Apply for Proof of Residence</Link>.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-forest-700">
            A connected ecosystem
          </p>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight text-forest-950 sm:text-4xl">
            Administration and community services, working together.
          </h2>
          <p className="mt-5 leading-7 text-stone-600">
            Makgotla brings community-facing services and governance
            administration into one coordinated digital environment.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((service) => (
            <article
              key={service.number}
              className="rounded-2xl border border-stone-200 bg-white p-6 transition hover:border-gold-500/60 hover:shadow-lg"
            >
              <p className="text-sm font-semibold tracking-widest text-gold-600">
                {service.number}
              </p>
              <h3 className="mt-7 text-lg font-semibold text-forest-950">
                {service.title}
              </h3>
              <p className="mt-3 text-sm leading-6 text-stone-600">
                {service.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      <footer className="border-t border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-7 text-xs text-stone-500 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>
            &copy; {new Date().getFullYear()} Makgotla. Traditional Governance
            Management Platform.
          </p>
          <p>Secure community and administrative access.</p>
        </div>
      </footer>
    </main>
  );
}