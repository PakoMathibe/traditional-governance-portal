# Makgotla

Makgotla is a configurable traditional governance and community operations platform for South African traditional authorities. It is intended to support both a community self-service portal and a governance-administration workspace on one shared platform.

The canonical product requirements are in [MAKGOTLA-SYSTEM-REFERENCE.md](./MAKGOTLA-SYSTEM-REFERENCE.md). That document is the product source of truth; this README is an engineering entry point and must not be used to reduce the product scope.

## Technology

- Next.js App Router
- React
- TypeScript
- Supabase Auth and SSR
- PostgreSQL, using the `makgotla` application schema
- Tailwind CSS

## Local development

Requirements: Node.js compatible with the Vercel project runtime and npm.

```bash
npm ci
npm run dev
```

The application expects these environment variables:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY` (server-only; never expose with a `NEXT_PUBLIC_` prefix)

The secret key is used only by the server-side admin client. Do not commit environment files or expose server credentials to browser code.

## Available scripts

```bash
npm run dev
npm run build
npm run lint
npm run start
```

There is currently no committed automated test suite or CI workflow. A passing build is not a substitute for authorization, tenant-isolation and end-to-end workflow tests.

## Application areas currently represented in the code

- Authentication and official access
- Community land applications and land-change requests
- Proof of residence
- People, households, family relationships, guardians and Losika
- Traditional leadership and councils
- Community succession participation and objections
- Succession hearings, appeals, evidence, notices, decisions, implementation and reporting

These areas have varying levels of completion. A route or database table does not by itself mean that a feature is complete, tested or enabled for every role.

## Database and migrations — important

The connected Supabase project currently reports 120 applied migration-history entries, while this repository contains 20 migration SQL files. Their version IDs do not exactly match. The repository is therefore **not yet a verified, reproducible database installation source**.

Do not run a blind migration reset, mark missing migrations as applied, or fabricate historical migration files. The required next step is to recover trustworthy historical SQL where possible, otherwise create a clearly labelled current-state schema baseline from a controlled schema-only extraction, then replay and compare it in a separate clean environment. Preserve the existing connected project and its records.

Application schema: `makgotla`. Review [MAKGOTLA-SYSTEM-REFERENCE.md](./MAKGOTLA-SYSTEM-REFERENCE.md) for the current migration recovery and security findings.

## Vercel

The Vercel project is `traditional-governance-portal`. Git deployments are explicitly disabled in `vercel.json`; deployments must not be assumed to follow GitHub pushes automatically. Confirm the exact commit and environment before deploying. Production must only be updated after the current commit passes the agreed build and acceptance gates.

## Product scope and delivery status

Makgotla remains broader than the modules currently implemented. Configurable roles and scoped permissions, a complete structure/workforce administration layer, reusable workflow configuration, finance, Mabitla/burial, livestock, initiation, general Lekgotla case management, full meetings and communication capabilities remain in the product requirements.

See the latest reconciliation and requirements-to-delivery notes in [MAKGOTLA-SYSTEM-REFERENCE.md](./MAKGOTLA-SYSTEM-REFERENCE.md). Do not treat this README as an implementation-completion claim.
