"use client";

import Link from "next/link";
import { useState } from "react";

type DashboardProps = {
  displayName: string;
  email: string;
  roleLabel: string;
  scopeLabel: string;
  accountType: "platform" | "authority_admin" | "governance_official";
};

type NavigationItem = {
  label: string;
  description: string;
  icon: string;
};

const authorityNavigation: NavigationItem[] = [
  { label: "Overview", description: "Dashboard overview", icon: "grid" },
  { label: "Community", description: "Community administration", icon: "users" },
  { label: "Governance", description: "Governance structures", icon: "landmark" },
  { label: "Meetings", description: "Meetings and attendance", icon: "calendar" },
  { label: "Resolutions", description: "Resolutions and minutes", icon: "file" },
  { label: "Announcements", description: "Community communication", icon: "megaphone" },
  { label: "Reports", description: "Governance reporting", icon: "chart" },
];

const platformNavigation: NavigationItem[] = [
  { label: "Overview", description: "Platform overview", icon: "grid" },
  { label: "Authorities", description: "Authority onboarding", icon: "landmark" },
  { label: "Platform accounts", description: "Account administration", icon: "users" },
  { label: "Configuration", description: "Platform configuration", icon: "settings" },
  { label: "Support", description: "Cross-authority support", icon: "headset" },
];

const iconPaths: Record<string, string> = {
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z",
  users: "M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M20 8v6 M23 11h-6",
  landmark: "M3 10h18 M5 10v9 M9 10v9 M15 10v9 M19 10v9 M2 21h20 M12 3 2 8h20z",
  calendar: "M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2z",
  file: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M8 13h8 M8 17h8",
  megaphone: "M3 11v2a2 2 0 0 0 2 2h2l4 5V4L7 9H5a2 2 0 0 0-2 2z M11 9l9-4v14l-9-4 M7 15l1 5",
  chart: "M3 3v18h18 M8 16V9 M13 16V5 M18 16v-4",
  settings: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.5 2.6-.2-.1a1.7 1.7 0 0 0-1.9.3l-.1.1h-3l-.1-.2a1.7 1.7 0 0 0-1.5-1l-.2.1-2.6-1.5.1-.2a1.7 1.7 0 0 0-.3-1.9l-.1-.1v-3l.2-.1a1.7 1.7 0 0 0 1-1.5l-.1-.2 1.5-2.6.2.1a1.7 1.7 0 0 0 1.9-.3l.1-.1h3l.1.2a1.7 1.7 0 0 0 1.5 1l.2-.1 2.6 1.5-.1.2a1.7 1.7 0 0 0 .3 1.9l.1.1v3z",
  headset: "M3 13v-2a9 9 0 0 1 18 0v2 M3 13h4v7H5a2 2 0 0 1-2-2z M21 13h-4v7h2a2 2 0 0 0 2-2z M17 20a5 5 0 0 1-5 2",
};

function Icon({
  name,
  size = 20,
}: {
  name: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d={iconPaths[name] ?? iconPaths.grid} />
    </svg>
  );
}

function Initials({ name }: { name: string }) {
  const initials = name
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-forest-800 text-sm font-semibold text-white">
      {initials || "O"}
    </span>
  );
}

function SidebarContent({ navigation, activeSection, selectSection }: { navigation: NavigationItem[]; activeSection: string; selectSection: (label: string) => void }) {
    return (
      <div className="flex h-full flex-col">
        <div className="flex h-[76px] items-center gap-3 border-b border-white/10 px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-500 text-lg font-bold text-forest-950">
            M
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight text-white">
              Makgotla
            </p>
            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-white/50">
              Governance platform
            </p>
          </div>
        </div>

        <div className="px-5 pt-7 pb-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">
            Workspace
          </p>
        </div>

        <nav aria-label="Main navigation" className="flex-1 space-y-1 px-3">
          {navigation.map((item) => {
            const active = activeSection === item.label;

            return (
              <button
                key={item.label}
                type="button"
                onClick={() => selectSection(item.label)}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm transition ${
                  active
                    ? "bg-white/10 font-semibold text-white"
                    : "text-white/65 hover:bg-white/5 hover:text-white"
                }`}
              >
                <span
                  className={
                    active ? "text-gold-400" : "text-white/50"
                  }
                >
                  <Icon name={item.icon} size={18} />
                </span>
                {item.label}
                {active && (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-gold-400" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="rounded-xl bg-white/5 p-3">
            <div className="flex items-center gap-2 text-xs font-medium text-white/80">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Secure official session
            </div>
            <p className="mt-2 text-[11px] leading-5 text-white/45">
              Your workspace access is verified by Makgotla.
            </p>
          </div>
        </div>
      </div>
    );
  }


export default function OfficialDashboard({
  displayName,
  email,
  roleLabel,
  scopeLabel,
  accountType,
}: DashboardProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("Overview");

  const navigation =
    accountType === "platform"
      ? platformNavigation
      : authorityNavigation;

  const isOverview = activeSection === "Overview";

  function selectSection(label: string) {
    setActiveSection(label);
    setMobileOpen(false);
  }


  return (
    <div className="min-h-screen bg-[#f5f6f3]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[260px] bg-forest-950 lg:block">
        <SidebarContent navigation={navigation} activeSection={activeSection} selectSection={selectSection} />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-black/50"
          />
          <aside className="absolute inset-y-0 left-0 w-[min(290px,85vw)] bg-forest-950 shadow-2xl">
            <div className="flex h-14 items-center justify-end px-4">
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="rounded-lg p-2 text-white/70 hover:bg-white/10"
              >
                <span className="text-xl">×</span>
              </button>
            </div>
            <div className="h-[calc(100%-56px)]">
              <SidebarContent navigation={navigation} activeSection={activeSection} selectSection={selectSection} />
            </div>
          </aside>
        </div>
      )}

      <div className="min-h-screen lg:pl-[260px]">
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-stone-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg border border-stone-200 p-2 text-forest-900 hover:bg-stone-50 lg:hidden"
            >
              <svg
                width="21"
                height="21"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              >
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-forest-950 sm:text-base">
                {activeSection}
              </p>
              <p className="hidden text-xs text-stone-500 sm:block">
                Official administration workspace
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3 sm:gap-5">
            <div className="hidden text-right sm:block">
              <p className="max-w-[190px] truncate text-sm font-semibold text-stone-800">
                {displayName}
              </p>
              <p className="text-xs text-stone-500">{roleLabel}</p>
            </div>

            <div className="h-9 w-px bg-stone-200" />

            <div className="flex items-center gap-2">
              <Initials name={displayName} />
              <span className="hidden text-xs font-medium text-stone-500 xl:block">
                Official
              </span>
            </div>

            <form action="/logout" method="post">
              <button
                type="submit"
                className="rounded-lg border border-stone-200 px-3 py-2 text-xs font-semibold text-stone-700 transition hover:border-forest-700 hover:text-forest-800 sm:px-4 sm:text-sm"
              >
                Sign out
              </button>
            </form>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="mb-2 flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-600" />
                <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-emerald-800">
                  Official workspace
                </p>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-forest-950 sm:text-3xl">
                {isOverview ? "Good day" : activeSection}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-500">
                {isOverview
                  ? "Manage and oversee your governance responsibilities from one workspace."
                  : `${activeSection} workspace. This module has not yet been connected to live records.`}
              </p>
            </div>

            <div className="flex items-center gap-2 self-start rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-600 sm:self-auto">
              <Icon name="landmark" size={15} />
              <span className="max-w-[220px] truncate">{scopeLabel}</span>
            </div>
          </div>

          {isOverview ? (
            <>
              <section className="portal-grid overflow-hidden rounded-2xl bg-forest-950 p-5 text-white sm:p-7 lg:p-8">
                <div className="relative z-10 max-w-3xl">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.15em] text-gold-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    Access verified
                  </span>
                  <h2 className="mt-5 text-xl font-semibold tracking-tight sm:text-2xl">
                    Welcome to your governance workspace
                  </h2>
                  <p className="mt-3 max-w-2xl text-sm leading-7 text-white/65">
                    Your signed-in account has passed the official access
                    checks. Your workspace is organised around your assigned
                    role and governance scope.
                  </p>
                  <div className="mt-6 flex flex-wrap gap-x-8 gap-y-4 border-t border-white/10 pt-5">
                    <div>
                      <p className="text-[10px] uppercase tracking-widest text-white/40">
                        Account role
                      </p>
                      <p className="mt-1 text-sm font-medium text-white">
                        {roleLabel}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-widest text-white/40">
                        Governance scope
                      </p>
                      <p className="mt-1 text-sm font-medium text-white">
                        {scopeLabel}
                      </p>
                    </div>
                  </div>
                </div>
                {accountType !== "platform" ? (
                  <div className="mt-6">
                    <a
                      href={accountType === "governance_official" ? "/official/my-cases" : "/official/cases"}
                      className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/15"
                    >
                      {accountType === "governance_official" ? "Open my assigned cases" : "Open application case management"}
                      <span aria-hidden="true">→</span>
                    </a>
                  </div>
                ) : null}
                <div className="mt-6 hidden text-gold-400/30 lg:flex lg:justify-end">
                  <Icon name="landmark" size={100} />
                </div>
              </section>

              <section className="mt-8">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-forest-950">
                      Workspace summary
                    </h2>
                    <p className="mt-1 text-xs text-stone-500">
                      Live indicators will appear when the relevant modules are connected.
                    </p>
                  </div>
                  <span className="rounded-md bg-stone-200/70 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-stone-600">
                    Not yet connected
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    { label: "Community members", icon: "users", note: "Member records" },
                    { label: "Governance structures", icon: "landmark", note: "Registered structures" },
                    { label: "Upcoming meetings", icon: "calendar", note: "Meeting schedule" },
                    { label: "Pending requests", icon: "file", note: "Items requiring review" },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl border border-stone-200 bg-white p-5 shadow-[0_2px_8px_rgba(20,37,31,0.025)]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cream-100 text-forest-800">
                          <Icon name={item.icon} size={19} />
                        </span>
                        <span className="text-[10px] font-medium uppercase tracking-wide text-stone-400">
                          Awaiting data
                        </span>
                      </div>
                      <p className="mt-5 text-sm font-semibold text-stone-700">
                        {item.label}
                      </p>
                      <p className="mt-1 text-xs text-stone-400">
                        {item.note}
                      </p>
                      <p className="mt-3 text-2xl font-semibold text-stone-300">
                        —
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {accountType === "authority_admin" && (
                <section className="mt-6 rounded-xl border border-stone-200 bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-semibold text-forest-950">Governance documents</h2>
                      <p className="mt-1 text-sm text-stone-500">Register, review and control official governance records.</p>
                    </div>
                    <div className="flex flex-wrap gap-2"><Link href="/official/reviews" className="rounded-lg bg-forest-950 px-4 py-2 text-sm font-semibold text-white">Review queue →</Link><Link href="/official/documents" className="rounded-lg border px-4 py-2 text-sm font-semibold text-forest-950">Document register</Link><Link href="/official/compliance" className="rounded-lg border px-4 py-2 text-sm font-semibold text-forest-950">Compliance report</Link><Link href="/official/appointments" className="rounded-lg border px-4 py-2 text-sm font-semibold text-forest-950">Officials & appointments</Link><Link href="/official/workforce" className="rounded-lg border px-4 py-2 text-sm font-semibold text-forest-950">Employee workforce</Link><Link href="/official/workforce/lifecycle" className="rounded-lg border px-4 py-2 text-sm font-semibold text-forest-950">Onboarding & offboarding</Link><Link href="/official/workforce/leave" className="rounded-lg border px-4 py-2 text-sm font-semibold text-forest-950">Leave management</Link></div>
                  </div>
                </section>
              )}

              <section className="mt-8 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
                <div className="rounded-xl border border-stone-200 bg-white p-5 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-bold text-forest-950">
                        Recent activity
                      </h2>
                      <p className="mt-1 text-xs text-stone-500">
                        Governance and administrative activity
                      </p>
                    </div>
                    <Icon name="chart" size={19} />
                  </div>
                  <div className="mt-6 flex min-h-36 flex-col items-center justify-center rounded-lg border border-dashed border-stone-200 bg-stone-50/60 px-4 text-center">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-stone-400 shadow-sm">
                      <Icon name="file" size={19} />
                    </span>
                    <p className="mt-3 text-sm font-medium text-stone-700">
                      No activity to display
                    </p>
                    <p className="mt-1 max-w-sm text-xs leading-5 text-stone-500">
                      Activity records will appear here once the relevant
                      governance modules and audit feeds are implemented.
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-stone-200 bg-white p-5 sm:p-6">
                  <h2 className="text-sm font-bold text-forest-950">
                    Account information
                  </h2>
                  <p className="mt-1 text-xs text-stone-500">
                    Your verified official identity
                  </p>

                  <div className="mt-5 flex items-center gap-3">
                    <Initials name={displayName} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-stone-800">
                        {displayName}
                      </p>
                      <p className="truncate text-xs text-stone-500">
                        {email}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 space-y-4 border-t border-stone-100 pt-4">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                        Assigned role
                      </p>
                      <p className="mt-1 text-sm font-medium text-stone-700">
                        {roleLabel}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                        Access scope
                      </p>
                      <p className="mt-1 text-sm font-medium text-stone-700">
                        {scopeLabel}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                        Session status
                      </p>
                      <p className="mt-1 flex items-center gap-2 text-sm font-medium text-emerald-700">
                        <span className="h-2 w-2 rounded-full bg-emerald-500" />
                        Authenticated
                      </p>
                    </div>
                  </div>
                </div>
              </section>
            </>
          ) : activeSection === "Meetings" && accountType === "authority_admin" ? (
            <section className="rounded-xl border border-stone-200 bg-white p-6 sm:p-8">
              <h2 className="text-lg font-bold text-forest-950">Meetings and attendance</h2>
              <p className="mt-2 text-sm text-stone-600">Schedule governance meetings and manage the meeting register.</p>
              <a href="/official/meetings" className="mt-5 inline-block rounded-lg bg-forest-950 px-4 py-2 text-sm font-semibold text-white">Open meetings register</a>
            </section>
          ) : activeSection === "Announcements" && accountType === "authority_admin" ? (
            <section className="rounded-xl border border-stone-200 bg-white p-6 sm:p-8">
              <h2 className="text-lg font-bold text-forest-950">Community announcements</h2>
              <p className="mt-2 text-sm text-stone-600">Draft, publish and withdraw authority-wide community updates.</p>
              <a href="/official/announcements" className="mt-5 inline-block rounded-lg bg-forest-950 px-4 py-2 text-sm font-semibold text-white">Open publication register</a>
            </section>
          ) : (
            <section className="rounded-xl border border-stone-200 bg-white p-6 sm:p-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-cream-100 text-forest-800">
                <Icon
                  name={
                    navigation.find((item) => item.label === activeSection)?.icon ??
                    "grid"
                  }
                  size={23}
                />
              </div>
              <h2 className="mt-5 text-lg font-bold text-forest-950">
                {activeSection}
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-7 text-stone-500">
                This workspace section is part of the Makgotla administration
                structure. Its data views, actions and permissions will be
                implemented and tested before it is enabled for operational use.
              </p>
              <div className="mt-6 inline-flex items-center gap-2 rounded-lg bg-cream-100 px-3 py-2 text-xs font-semibold text-forest-800">
                <span className="h-2 w-2 rounded-full bg-gold-500" />
                Module not yet connected
              </div>
              <button
                type="button"
                onClick={() => selectSection("Overview")}
                className="mt-7 block text-sm font-semibold text-forest-800 hover:text-forest-600"
              >
                ← Return to overview
              </button>
            </section>
          )}

          <footer className="mt-10 flex flex-col gap-2 border-t border-stone-200 py-5 text-[11px] text-stone-400 sm:flex-row sm:items-center sm:justify-between">
            <p>Makgotla · Traditional Governance Platform</p>
            <p>Official administration workspace</p>
          </footer>
        </main>
      </div>
    </div>
  );
}