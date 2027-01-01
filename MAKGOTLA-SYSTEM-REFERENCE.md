# MAKGOTLA — SYSTEM REFERENCE DOCUMENT

**Traditional Governance & Community Management Platform**

Version: 1.0 (Reference Document)
Status: Foundational functional requirements — the canonical reference for the project
Purpose: If we ever lose direction, we return to this document.

---

## How to read this document

This document is the **source of truth** for what Makgotla is and what it must do. It is not a design document and it is not a technical specification. It is the list of what the product must do, written so that a traditional council, a developer, a tester and a funder can all read it and agree on the same thing.

Two rules apply to this document:

1. **Nothing is removed without agreement.** If a requirement is deferred, it is marked as deferred with a reason, not deleted. If a requirement is changed, the change is recorded. The document grows; it does not quietly shrink.
2. **Every build step is checked against this document.** When code is written, the response states which section it implements and which it does not yet. That is how features stop disappearing.

---

## 1. What Makgotla is

Makgotla is a **digital operational management system for a traditional authority and its community**. It is not a website with a login page. It is the system that replaces paper files, notebooks, Excel spreadsheets, WhatsApp messages and physical visits for the day-to-day administration of a traditional council and the services it provides to its people.

It is modelled on the same principles as SAP, Microsoft Dynamics, Odoo or a municipal management system: the value is not in the login page, it is in the ability to **run an organisation, manage information, process requests, perform work, maintain records and communicate with the people served**.

Makgotla must be **configurable by each traditional authority**. It must not hard-code one council's structure, one council's titles, one council's fees or one council's approval process. Each authority configures its own structures, roles, permissions, services, workflows, fees and terminology. The platform supplies the machinery; the authority configures how it operates.

Makgotla is built to be reusable across traditional authorities in South Africa, and beyond traditional governance to other types of organisations that need the same capabilities. The first intended demonstration environment is a **fictional Tswana traditional authority**, clearly labelled as fictional and not implying endorsement by the Royal Bafokeng Nation or any real authority. Demonstration data uses Tswana names, terms and structures so that the product feels native to the people it serves.

---

## 2. The two working environments

Makgotla has two connected environments. They are **not two separate systems**. They are two interfaces to the same operational platform, with different access rules.

### 2.1 Community Portal

For community members, families and individuals. On a phone (the primary case) it should look and feel like a native mobile application — bottom tab bar, full-bleed cards, large tap targets, safe-area insets for notches, no horizontal scrolling, app-like typography. On a desktop it should look like a proper member dashboard — persistent navigation, multi-column content, the same design system.

What a community member must be able to do:

- Register an account and manage their own profile.
- View and update their own personal details.
- View their family and household record, and the family members linked to them.
- Submit applications and forms online.
- Upload supporting documents.
- Make permitted payments and contributions, and download receipts.
- Track the progress of applications and requests.
- Receive notifications (in-app and by email/SMS where configured).
- Retrieve official documents issued to them (certificates, letters, receipts).
- Read announcements, newsletters and notices published by their authority.
- Take part in community and lekgotla communication where permitted.
- Submit enquiries, complaints and service requests.
- View their own records, application history and payment history.
- Apply for services such as proof of residence, land/PTO, livestock, initiation, burial and graveyard matters, and lekgotla cases.

### 2.2 Governance Administration Portal

For employees, officials, office-bearers and management. On desktop it is a full administrative dashboard — sidebar, top bar, content region, tables, filters, status indicators, reports. On phone and tablet it remains a dashboard, adapted — the sidebar becomes a drawer, tables become stacked cards or scroll horizontally. It does not become a consumer phone-app shell, because administrators on phones are doing administrative work.

What an authorised administrator must be able to do:

- Manage the authority's profile, branding, structure and terminology.
- Manage villages, wards, makgotla, councils, governance bodies and their relationships.
- Manage community members, households and family records.
- Manage applications and service requests through configurable workflows.
- Review documents, request missing information, approve and reject.
- Manage land administration and PTO records.
- Manage livestock and grazing records.
- Manage burial, graveyard and mabitla records, including diphiri.
- Manage initiation-related records with appropriate restriction and sensitivity.
- Manage lekgotla matters and cases.
- Manage meetings, gatherings, events and their attendance.
- Manage resolutions, minutes and official records.
- Manage documents and correspondence.
- Manage financial records, levies, fees, contributions, fines and reconciliation.
- Publish announcements, newsletters and notices.
- Manage community and lekgotla communication.
- Generate reports, statistics and oversight views.
- Manage employees, officials, appointments, roles and permissions.
- View audit trails and system activity.
- Configure the authority's own roles, permissions, workflows, services and fees.

---

## 3. The people and families Makgotla must represent

### 3.1 A worked example — the Molefe family (fictional demonstration)

*Illustrative fictional household record. Not a real family. Used only for demonstration.*

- **Tebogo Molefe** — household representative · Village A · Kgotla 1. The person through whom the household is registered, and who can act on behalf of the family where authorised.
- **Adult child 1 (Naledi Molefe)** — lives in Johannesburg. Has her own Makgotla account, is linked to the Molefe family record, and can act on the family's behalf to the extent her role permits.
- **Adult child 2 (Kagiso Molefe)** — lives in Cape Town. Same as above.
- **Grandchildren** — linked through their parent or guardian. Represented in the system, possibly without their own accounts until they are old enough, and managed through a guardian.

The purpose of the worked example is to hold the system to a real standard: **can the Molefe family be managed digitally, end to end, from anywhere?**

### 3.2 The requirements the example exposes

A family must **not** simply be a collection of unrelated user accounts. The database must represent:

- The **household** as a unit (address, village, kgotla, registration status).
- **Family relationships** (parent, child, guardian, dependant) as distinct from accounts.
- **Linked members** who have their own accounts but belong to the household.
- **Dependants and minors**, represented by a guardian, who may not yet have accounts.
- **Family/clan (Losika)** affiliation where the authority records it.
- **Authorisation to act on behalf of the family** — a member of the family may be permitted to submit applications or make payments for the household; another linked member may not. This is a permission decision, not a family-tree decision.

The system must support people who do not have an online account at all, and people whose family relationships need verification before they are accepted.

---

## 4. What the Molefe family must be able to do (worked scenarios)

These scenarios are the acceptance tests for the community side of Makgotla. They are fictional and illustrative, but every capability in them is a requirement.

### Scenario A — Family payments and contributions

Tebogo's adult children live elsewhere but are linked to the Molefe family record and have their own accounts.

They must be able to:

1. Log into the community portal.
2. Find their linked family or household.
3. See which payments, levies or contributions are due, where applicable.
4. Make an authorised payment or contribution online.
5. Receive a payment confirmation.
6. View their own and the family's payment history (as permitted).
7. Download a receipt.
8. Raise a query if a payment is wrong.

The system must associate each payment with the correct **family, payer, obligation and organisational unit**.

The employee or official responsible for that family's administration must be able to see the payment and reconcile it. **But not every person working at the kgotla should see every family's financial information.** For example:

- A records clerk may see that a payment has been received.
- A finance officer may see the amount, reference and reconciliation details.
- A village administrator may see payment status for families in their assigned village.
- A person from another village must not automatically see the Molefe family's financial details.

Makgotla must distinguish between a **payment** (money received), a **payment obligation** (an amount due under a rule), and a **contribution** (a voluntary or category-specific payment). Not every authority collects the same fees. **The authority must configure its own payment categories, rules, fees, contributions and fines.** This includes fees and collections connected to burial and graveyard administration (see Section 8).

### Scenario B — Registering a new family member

Suppose Naledi has a child. She must not have to travel to the traditional authority to submit a document that can be submitted online.

She must be able to:

1. Log into Makgotla.
2. Open her family record.
3. Select an action such as **Register a new family member**.
4. Complete the relevant form.
5. Upload supporting documents.
6. Submit the application.
7. Receive a reference number.
8. Track the application.
9. Receive notifications if information is missing.
10. Receive the final outcome.

The system must create a **work item** for the relevant administrator. The administrator must be able to:

- Open the submitted application.
- View the applicant's information.
- View and download uploaded documents.
- Check whether required documents are present.
- Mark documents accepted or rejected.
- Request additional information.
- Add internal notes.
- Assign the application to another employee.
- Approve or reject, if authorised.
- Update the family register on approval.
- Notify the applicant of the outcome.

This is a **complete digital business process**, not an online form that sends an email.

### Scenario C — The administrator's work queue

The employee responsible for Village A starts work and opens Makgotla. Instead of a spreadsheet or paper files, they see their **work queue**:

- New applications.
- Applications awaiting documents.
- Applications ready for review.
- Items assigned to me.
- Recent work, with statuses such as *New*, *Action needed*, *Pending*.

*Illustrative interface and fictional records, not live application data.*

The employee does not need to understand the permission architecture. They need to see their assigned work and have the tools to complete it.

---

## 5. Organisational structure must be configurable

A traditional authority may have several villages, each with multiple makgotla. Other authorities organise themselves differently. Another type of organisation might have a board, executive management, departments and regional offices. **Makgotla must support all of these without developers rewriting the application.**

The organisation must have a **structure builder**. An authorised administrator must be able to create, rename, reorganise, deactivate and manage:

- Villages, wards and local units.
- Makgotla, councils and governance bodies.
- Committees and other decision-making bodies.
- Departments and divisions.
- Reporting relationships and parents/children in the hierarchy.
- Titles and terminology (the same unit may be called a *Kgotla* in one authority and something else in another).

**Nothing about the hierarchy may be hard-coded**: not the number of villages, not the number of makgotla, not the levels, not the titles, not the reporting lines.

**Historical records must retain their original organisational context.** Renaming a village or moving a unit must not silently rewrite old applications, approvals or financial records. The system must keep the version of the structure that was true when the record was created.

---

## 6. People, employees, officials and appointments

Makgotla must distinguish clearly between:

- **Community members** — people the authority serves.
- **Employees** — people who work for the authority (administrators, clerks, finance officers, etc.).
- **Officials and office-bearers** — appointed or traditional positions (Dikgosana, council members, the Kgosi, etc.).
- **Platform administrators** — people who administer the Makgotla platform itself, separately from any one authority.

A person can be more than one of these. A person can hold more than one role. A person can hold a role in more than one place.

The system must manage **people doing work**, not merely people belonging to a council. It must support:

- Assignments and responsibilities.
- Temporary and acting appointments.
- Leave cover.
- Multiple responsibilities for one person.
- Expiry dates on appointments.
- Changing scope when a person moves between villages or units.

When an employee leaves and a replacement arrives, an administrator must be able to **revoke the old access and assign the new person the appropriate access** — without a developer.

---

## 7. Administration and access — roles, permissions and scope

This is the core of the configurable system. The requirements are explicit.

### 7.1 The distinction between the concepts

- **Authentication** answers *"who are you?"* Logging in proves identity. It does not grant authority.
- **Organisation membership** answers *"where do you belong?"*
- **Roles** describe a person's *functional capacity* — for example *Council Secretary*, *Finance Officer*, *Records Clerk*, *Application Reviewer*. Roles are **created and managed by the authority**, not hard-coded by developers.
- **Permissions** define the actual actions a person may perform — e.g. `meetings.view`, `meetings.create`, `minutes.approve`, `payments.confirm`. Permissions come from a **catalogue the platform maintains** (because a permission is only real if there is code that enforces it). The authority chooses **which permissions a role gets**.
- **Scope** answers *"where can you do it?"* — whole authority, a specific governance body, a specific village or unit, a specific set of records, or records assigned to the person.
- **Authorization** is the decision: identity + membership + roles + permissions + scope + validity + applicable policy → **allow or deny**.

**Permission answers what you can do. Scope answers where you can do it.**

### 7.2 A worked example

An authority employs 15 people. The authority must be able to configure arrangements such as:

| Employee | Responsibility | What they can do |
|---|---|---|
| Employee A | Village administrator | Manage assigned village records |
| Employee B | Finance officer | Manage and reconcile payments |
| Employee C | Records clerk | Capture and update records |
| Employee D | Application reviewer | Review submitted applications |
| Employee E | HR administrator | Manage employee records |
| Employee F | Authority manager | Manage authorised operations |

The organisation must be able to **change these arrangements at any time**, without a developer:

- Revoke Employee C's access when they leave; assign Employee G.
- Change Employee G's scope when they move from Village A to Village B.
- Create a new position, e.g. *Community Liaison Officer*, and configure its access.
- Change the document approval process.
- Create a new role, give it permissions, assign it to a user, change its name, revoke it, archive it, or deactivate it.

### 7.3 What must be configurable and what must be enforced

The firm architectural boundary:

| **Built into Makgotla (the platform)** | **Configured by each organisation (rows in tables)** |
|---|---|
| Authentication engine | Users and memberships |
| Authorization engine (`can(user, permission, scope)`) | Roles and assignments |
| The permission catalogue | Which permissions each role holds |
| Database security (RLS, tenant isolation) | Organisational structures |
| Workflow engine | Workflow definitions |
| Document storage and access controls | Document requirements |
| Notification engine | Notification templates and rules |
| Payment processing infrastructure | Payment categories, fees, obligations and fines |
| Audit engine | Operational approval procedures |
| Reporting infrastructure | Report configurations and access |

The platform supplies the machinery. Each organisation configures how it operates.

**Organisation administrators can configure roles, permissions and workflow within the capabilities Makgotla supports. They cannot disable server-side authorization, database isolation, financial integrity controls or audit controls.**

### 7.4 What "not hard-coded" means in practice

- There must be **no role names in the code**. The two hard-coded role codes in the current foundation are scaffolding to be replaced by database-driven roles.
- There must be **no fixed navigation or module lists in the code**. What a user sees is derived from the permissions they hold.
- There must be **no fixed hierarchy**. The council's structure is rows in tables it edits.
- The only fixed enforcement is the `can()` function and the RLS policies. Those are the platform's guarantee and must not be editable by an organisation, because if they were, an organisation could disable its own tenant isolation.

This is the same pattern used by SAP (roles and authorization profiles as data; authorization check in code), Oracle Fusion (job roles + data access as data), Microsoft Dynamics (security roles and permissions as data), and Odoo (groups, access control lists and record rules as data). It is the industry standard for enterprise role-based access, and it is what Makgotla adopts.

---

## 8. Burial, graveyard and Mabitla administration — including Diphiri

Burial and graveyard administration is a core service and must be treated with the same operational depth as any other module. It is **not** renamed or replaced. It is extended.

### 8.1 The functions

- Burial applications and approvals.
- Graveyard and **Mabitla** records.
- Grave allocation, stand numbers and grave records.
- Burial records and the family/community history connected to them.
- Diphiri administration (see below).
- Fees, fines and money collection connected to burial and graveyard work.

### 8.2 Diphiri

**Diphiri** are people from the community who dig graves and perform related work for the authority. They are part of the operational reality of burial administration and must be represented in the system.

The Diphiri module must support:

- A **register of Diphiri** — who they are, their contact details, status, and the area or graveyard they work with.
- **Assignment of Diphiri to burial work** — which Diphiri are assigned to which burial or graveyard task.
- **Fees and payments to Diphiri** — what they are paid, for what, and when.
- **Diphiri's own fees and contributions** — where applicable, what a Diphiri owes or contributes.
- **Configurable by the authority.** The authority must be able to define its own fee structures, contribution categories, rates, payment rules and collection rules. Nothing about Diphiri fees is hard-coded.

### 8.3 Fines, fees and money collection — dynamic

The authority must be able to configure its own financial categories and rules for burial and graveyard administration, including:

- Burial fees.
- Graveyard and Mabitla fees.
- Diphiri fees and Diphiri contributions.
- Fines and penalties (for example, for late registration, unauthorised burial, or other violations the authority defines).
- Any other fee, levy, contribution or collection category the authority needs.

Each category must have configurable amount, who pays, when it is due, what it applies to, and how it is collected, reconciled and receipted. **The categories and amounts are rows in tables the authority edits, not fixed in code.**

### 8.4 A map of the graveyard — location and stand numbers

The system must be able to **show a graveyard and its location**, and the **stand numbers** within it, in a way that a community member and an official can both use.

At minimum, this must allow:

- Recording the graveyard's location.
- Recording each grave or stand number within it.
- Linking a grave or stand to a burial record and to the family.
- Displaying the location on a map.
- Searching by stand number to find a grave.

The precise implementation (an interactive map, a schematic layout with stand numbers, or both) will be designed when the module is built, but the **requirement is that the graveyard and its stand numbers are visible and searchable, with location, in the system.** The authority must be able to configure its own graveyards and their layouts.

---

## 9. Meetings, gatherings and events

Meetings, gatherings and events are part of the operational life of a traditional authority, and they must be managed in the system, not only in the governance module.

The system must support:

- **Scheduling meetings, gatherings and events** — date, time, venue, purpose, organiser.
- **Attendance** — who attended, who was absent, who was represented.
- **Agendas** — what will be discussed.
- **Minutes** — what was decided, and by whom.
- **Resolutions** — formal decisions and their status.
- **Notifications and invitations** — telling the right people, in the right way, with the right permissions.
- **Follow-up actions and tasks** — what must happen after a meeting.
- **Documents** attached to the meeting (agendas, minutes, resolutions).

These must be available to the community where the authority chooses to publish them (for example, public notices of a gathering), and restricted to officials where confidentiality requires it.

---

## 10. Communication — newsletters, notices, and community and lekgotla chat

Communication is a first-class part of Makgotla, not an afterthought.

### 10.1 Newsletters and notices

The authority must be able to publish:

- **Newsletters** — periodic communications to the community.
- **Notices and announcements** — time-limited or urgent communications.
- **Targeted communications** — to a village, a kgotla, a role, a set of families, or the whole authority.
- **Messages from the authority's leadership** where appropriate.

Published content must be viewable by the right audience and, where the authority chooses, publicly.

### 10.2 Community and lekgotla chat

The system must allow **community and lekgotla communication** in a way that is safe and governed:

- **Lekgotla communication** — a space where the lekgotla can communicate with its members or its officials.
- **Community communication** — a space where the authority can communicate with the community, and, where the authority permits, the community can communicate back.
- **Permissions** — who may post, who may reply, who may moderate, who may read.
- **Governance** — the authority can configure whether a space is open, restricted, read-only or moderated.
- **Retention and audit** — messages are retained and attributable where required.

Chat must not be a free-for-all that bypasses the authority's governance. It must be configurable, moderated and auditable.

---

## 11. Operational modules — the full business scope

Makgotla is organised around these functional modules. They are business capabilities, not necessarily 15 separate applications or independent databases. They share the same foundations.

| Module | Main responsibility |
|---|---|
| **Organisation management** | Authorities, governance structures, villages, Kgotlas and local units, configurable hierarchy and terminology |
| **People management** | Community members, employees, officials, membership and verification |
| **Family management** | Losika, clans, households, family relationships, dependants, guardians and linked members |
| **Community services** | Certificates, proof of residence, complaints and service requests |
| **Land administration** | Land applications, PTOs and permissions |
| **Livestock administration** | Livestock registers, grazing permits and related records |
| **Initiation administration** | Applications, administration and restricted records |
| **Burial administration** | Burial applications, graveyard and Mabitla records, Diphiri, stand numbers and grave location mapping |
| **Lekgotla case management** | Disputes, submissions, case records and outcomes |
| **Finance** | Levies, tariffs, fees, fines, contributions, payments, statements and reconciliation |
| **Governance management** | Councils, Dikgosana, office-bearers, meetings, gatherings, events, resolutions and minutes |
| **Communication** | Notices, newsletters, announcements, community and lekgotla chat, messaging |
| **Workforce management** | Employees, appointments, assignments, responsibilities and access |
| **Workflow management** | Reviews, approvals, escalations and notifications |
| **Document management** | Uploads, verification, retention and official documents |
| **Reporting and oversight** | Operational dashboards, reports and audit history |

---

## 12. Applications, documents and workflows

### 12.1 Applications and forms

The authority must be able to define its own application types and forms: which applications it accepts, what fields they contain, what documents are required, who reviews them and who approves them. Applications must be linked to the correct person, family, household, authority and organisational unit.

### 12.2 Documents

Documents must be uploaded, classified, reviewed, requested, retained and (where the authority chooses) issued as official documents. Document requirements are configurable by the authority. Document access is governed by permissions and by the sensitivity of the document (see Section 13).

### 12.3 Workflows

One authority may require a different approval process from another. The workflow engine must allow authorised administrators to configure:

- Application stages.
- Required forms and fields.
- Required supporting documents.
- Responsible departments or units.
- Reviewers and approvers.
- Approval levels.
- Rejection reasons.
- Resubmission requirements.
- Notification rules.
- Deadlines and escalation rules.

**Administrators can configure supported workflow rules, but they cannot configure away essential security, financial integrity or audit controls.**

### 12.4 The Proof of Residence example — the first complete workflow

Proof of Residence is used as the first complete operational workflow because it exercises almost every foundational capability.

1. Community member logs in, selects the service, completes the application and uploads supporting documents.
2. The system links the application to the member, household, authority and relevant organisational unit.
3. A case is created, required information is checked and the case is routed to the responsible official.
4. The official reviews the information, verifies documents and requests corrections if necessary.
5. The application is routed to the appropriate approver according to the authority's configured rules.
6. The authorised official issues the certificate.
7. The community member receives notification and retrieves the certificate from their account.
8. The application, decisions, document history, timestamps and responsible users are retained in audit.

Once this works properly, the same framework is reused for land applications, livestock permits, burial applications and other services, adding only the domain-specific data and rules each requires.

---

## 13. Security, privacy and sensitivity

Security is designed in from the beginning, not added at the end.

### 13.1 Layers of enforcement

| Layer | Responsibility |
|---|---|
| Supabase Auth | Verify identity and manage sessions |
| Next.js server | Check access before serving protected pages and performing actions |
| Authorization service (`can()`) | Evaluate roles, permissions, scope and policies |
| Supabase RLS | Restrict database operations and tenant data |
| Audit system | Record important security and administrative events |

**Hiding a button is not authorization.** The server must independently enforce every decision. A user could attempt to bypass the interface by calling an API directly, manipulating URLs or submitting their own requests. The platform must never rely on the user interface alone.

### 13.2 Tenant isolation

Data belonging to one traditional authority must never be accessible to another authority except through explicit, carefully designed, audited platform permission. Tenant isolation is enforced in the database (RLS) and on the server, not only in the interface.

### 13.3 Sensitive information

Initiation records, family documents, land records, disputes, financial information, burial records and Diphiri records can contain highly sensitive personal information. Access, retention and disclosure rules for these must be designed into the modules from the beginning, not added after launch.

### 13.4 POPIA and data protection

Makgotla must follow POPIA-aligned data protection practices, including:

- Lawful collection and use of personal information.
- Purpose limitation and minimal collection.
- Secure storage and access.
- Retention and deletion rules.
- Data subject rights, where applicable.
- Appropriate handling of minors and dependants.

### 13.5 Audit

Important events must be recorded and attributable, including at least:

- Role creation, modification and revocation.
- Permission assignment and revocation.
- User appointment and removal.
- Changes to organisational structures.
- Access to sensitive records.
- Approval and rejection decisions.
- Platform support access.
- Failed or denied access attempts where appropriate.

---

## 14. Platform administration versus organisation administration

These are two distinct administrative environments and must remain separate.

**Makgotla Platform Administration** controls the platform itself:

- Manage organisations and subscriptions.
- Manage platform accounts.
- Configure platform-wide settings.
- Manage platform security.
- Provide authorised technical support.

**Organisation Administration** controls an individual authority:

- Manage its organisational structure.
- Create its own roles.
- Configure its own permissions within the catalogue.
- Manage its users and appointments.
- Manage its own governance processes.

**A platform administrator must not automatically have unrestricted access to every organisation's confidential records.**

- `authorities.manage` allows authorised platform administration of organisation records and configuration. **It must not automatically grant access to all governance records or personal information.**
- `cross_authority_support` must be a **separate, explicitly authorised, time-limited and audited capability**, with scope and audit controls. It should not be a permanent blanket access.
- The platform superadministrator also needs a distinct administrative model. An ordinary platform administrator must not be treated as a superadministrator.

The permission model that separates these capabilities is proposed in Section 15.

---

## 15. The permission catalogue (proposed)

The permission **catalogue** is the vocabulary of things the platform can enforce. It is maintained centrally (because a permission is only real if there is code that enforces it). Each authority composes roles from this catalogue.

The following are **proposed permission codes**, not yet existing database permissions. They will be refined as modules are built.

| Permission | Intended access |
|---|---|
| `authorities.manage` | Create and configure authority accounts and settings |
| `cross_authority_support` | Approved support access across authorities, with scope and audit controls |
| `governance_records.read` | Read authorised governance records |
| `community_records.read` | Read authorised community records |
| `personal_information.read` | Access protected personal information |
| `audit_events.read` | View authorised audit history |
| *(module-specific permissions will be added as modules are built, e.g. `meetings.view`, `meetings.create`, `minutes.approve`, `payments.confirm`, `burial.manage`, `diphiri.manage`, `graveyard.map.view`)* | |

**Recommendation reaffirmed: `authorities.manage` must not automatically grant access to all governance records or personal information. Platform administration and cross-authority data access are separate capabilities.**

---

## 16. The architecture

Makgotla is organised around six foundations. The two working environments (community portal and administration portal) sit on top of them.

1. **Organisation engine** — organisations, structures, units, people, families, households and relationships.
2. **Administration and access engine** — employees, users, roles, permissions, appointments and scopes.
3. **Operational records engine** — applications, documents, registers, payments, meetings, burial, land, livestock, initiation and other business records.
4. **Workflow engine** — tasks, assignments, reviews, approvals, rejections, resubmissions and escalation.
5. **Communication engine** — notifications, messages, announcements, newsletters, community and lekgotla chat, reminders and applicant correspondence.
6. **Reporting and audit engine** — operational dashboards, reports, financial reconciliation, historical records and accountability.

This also gives Makgotla a path to expand beyond traditional authorities. The underlying platform can support other organisations by configuring their structures, processes and terminology rather than rebuilding the software.

---

## 17. The technology stack

The stack is suitable and does not need to change to pursue this architecture.

| Layer | Technology |
|---|---|
| Frontend | Next.js 16.5.0, React 19.3.1 |
| Language | TypeScript |
| Styling | Tailwind CSS 4.3.3 |
| Application architecture | Next.js App Router |
| Database | PostgreSQL 17 (Supabase) |
| Authentication | Supabase Auth, server-side sessions |
| Database security | Row Level Security, tenant isolation |
| File storage | Private Supabase Storage |
| Deployment | Vercel or suitable cloud infrastructure |

Some integrations (SMS, payment providers) will be introduced when those modules are built.

---

## 18. The acceptance test

Before Makgotla can be called a real operational system, it must demonstrate this complete scenario — using the **fictional Molefe family** in the **fictional demonstration authority**.

- The Molefe family can be managed digitally from beginning to end.
- The family is registered under the correct authority, village and local structure.
- The adult children can access their own accounts and their authorised family information remotely.
- They can submit family applications and supporting documents.
- They can make permitted family payments and contributions, and receive receipts.
- Burial, graveyard and Diphiri matters can be administered, with stand numbers and location visible.
- The correct employees receive those applications and payment records.
- Employees can review, capture, update, approve, reject and request missing information according to their access.
- The family receives notifications and can track progress.
- Approved changes update the correct official records.
- All important actions are recorded and attributable.
- Other villages and organisations cannot access records they are not authorised to see.
- The authority can change its structures, employees, roles, permissions and workflows without requiring us to rewrite the application.
- The authority can publish notices and newsletters, and its community and lekgotla can communicate through the system where the authority allows it.
- The system's terminology, examples and demo data are Tswana, not foreign. The demonstration authority and its families are clearly labelled fictional and are not presented as endorsed by any real authority.

If this cannot be demonstrated, Makgotla has not yet delivered the system it set out to build.

---

## 19. What the current code is, relative to this document

This section exists so that the reference document is honest about progress. It must be updated as the project advances.

**Built and working (foundation):**

- Supabase Auth integration, server-side session handling and session refresh.
- Community sign-in, registration, password reset.
- Separate official sign-in, with server-side role verification.
- Tenant isolation with RLS, tested.
- An official dashboard shell with the verified official's authority and governance unit details.
- Audit events table exists and is the seed of the audit engine.

**Hard-coded today and must be replaced by database-driven configuration:**

- Two role codes (`authority_admin`, `governance_official`) recognised in the authorisation helper.
- Fixed navigation and module lists in the dashboard.
- Fixed assumption that authority administrators have no unit and governance officials do.

**Not yet built, and required by this document:**

- The permission catalogue and role tables.
- `can(user, permission, scope)` enforcement used everywhere.
- The admin screens for roles, permissions and assignments.
- People, families, households, Losika and relationships.
- Applications, cases, documents, workflows.
- Payments, fees, fines, contributions and reconciliation.
- Burial, graveyard, Mabitla, Diphiri and grave/stand mapping.
- Meetings, gatherings, events and attendance.
- Newsletters, notices, announcements and community/lekgotla chat.
- Land, livestock and initiation modules.
- Lekgotla case management.
- Reporting and audit screens.
- The community home and mobile-app experience that shows a family its record, applications, payments and notifications.
- The configurable structure builder.

---

## 20. How we work

This document is the spec. It does not shrink.

- Every build step is checked against this document and states which sections it implements and which it defers, with reasons.
- Nothing is removed without agreement. Deferred items are marked deferred, not deleted.
- Features do not disappear because a later conversation focuses on something else.
- Where a requirement depends on a fact we do not yet have (such as the current database schema), we confirm the fact before building on it, rather than guessing.
- Demonstration data is fictional, Tswana, and clearly labelled. It does not imply endorsement by any real authority.
- The product is judged by the acceptance test in Section 18, not by how attractive the pages are.

---

*End of reference document, version 1.0.*
## Implementation progress: family participation and succession hearings

- Existing land change, succession participant, consent, verification and hearing registers retained.
- Official-side hearing attendance and statement summaries are recorded against interested parties in the same case. Scheduled hearings can be updated; closed hearings display the recorded attendance.
- Uses the existing hearing-participant table; no schema migration or existing family record changes were required.
- Deferred: verified family self-service invitations, direct consent/objection submission, witness evidence uploads, notifications and end-to-end acceptance testing. These require a separately verified participant access workflow and testing with fictional accounts. Official attendance is not proof of consent or legal entitlement.
- Full permission-catalogue enforcement and the broader Section 18 acceptance scenario remain outstanding.

## Family participation — self-service phase

- Added verified adult community member invitation listing, hearing schedule visibility and one-time consent, objection or position statements. Responses are separate from official-assisted records and audited in Supabase.
- Family objections block succession approval pending a resolution workflow. No automatic entitlement or allocation changes result from a response.
- Deferred: official response review and objection resolution, evidence uploads, notifications, response amendments and end-to-end acceptance testing. No production readiness claim.

## Family objection resolution — incremental milestone

- Officials can record a documented resolution against a community-submitted objection using the existing participant issue register. The original response remains immutable.
- Succession approval checks for a resolved or withdrawn issue with a recorded reason; other succession approval checks remain in force. An administrative resolution is not proof of legal entitlement or family consent.
- Deferred: dedicated witness evidence uploads, hearing outcome linkage, participant notification, resolution amendments and end-to-end testing. These require a fuller evidence and review workflow.

## Witness evidence register — incremental milestone

- Authority administrators can register witness statements, oral evidence and document references against a succession case, optionally linked to a hearing and interested person.
- Evidence records are immutable after registration except for a single documented review. Review outcomes are verified, inconclusive or not verified. Database checks enforce case and authority linkage; changes are audited.
- Existing hearing scheduling, attendance and outcome recording remain in place. Evidence review is not a legal determination and does not itself change succession approval rules.
- Deferred: dedicated evidence file uploads and downloads, hearing outcome linkage to individual evidence, participant notifications, review amendments, and end-to-end testing. Evidence references are not file uploads.

## Hearing evidence bundle — incremental milestone

- The official succession workspace displays a hearing-specific bundle of linked evidence references, summaries and review outcomes, including the number awaiting review.
- Existing case and hearing records are reused; no database migration or existing records were changed.
- Deferred: actual file uploads and retrieval, formal linkage of hearing findings to individual evidence, participant notifications and evidence access history. The bundle is a display of registered references, not a downloadable or sealed hearing pack. End-to-end testing remains outstanding.

## Succession evidence attachments — incremental milestone

- Authority administrators can attach PDF, JPEG or PNG files (maximum 900 KB) to pending evidence records. Attachments inherit the evidence case and optional hearing linkage.
- Files use the existing private land-evidence bucket, with time-limited signed retrieval links. Attachment metadata is retained and audited through database records; pending uploads may remain if an upload fails.
- Existing evidence and community records were not modified. Two additive database migrations create the attachment register and metadata guard.
- Deferred: community self-service uploads, larger files, malware scanning, attachment replacement and cleanup, per-download access history, notifications and end-to-end acceptance testing. File signature checks are not malware scanning. Do not use real sensitive documents until the full workflow has been tested.

## Succession participant notifications — incremental milestone

- A community inbox lists hearing invitations, hearing status outcomes and issue resolutions for the signed-in user's verified self-linked person record. The inbox supports marking individual notifications as read.
- Database triggers create in-app notices when an official records an invitation in hearing attendance, changes a hearing to held, adjourned or cancelled, or resolves or withdraws a participant issue. Hearing outcome notices go to recorded hearing participants. Notices direct participants to the authority for formal details; private findings and evidence are not included.
- Notifications are protected by recipient-based row policies. No email or SMS is sent. Existing records were not backfilled or modified.
- Deferred: formal findings linked to individual evidence, published outcome documents, officer notification history and read-receipt reporting, delivery channels, rescheduling notices, and end-to-end testing with fictional accounts. Notification records are not proof of delivery or legal service.

## Formal succession hearing decisions — incremental milestone

- Authority administrators can save a structured finding, decision and reasons for a held hearing, with optional links to verified evidence from the same case and hearing.
- A saved draft can be published when its contents match the saved record. Published decisions are immutable through the decision workflow. Draft saves and publication retain actor, timestamp and snapshots in the decision history.
- Publication generates in-app notices for recorded hearing participants. Verified self-linked participants can view published decisions in their succession inbox; drafts and history are restricted to authority administrators.
- No land allocation, entitlement or succession approval is changed automatically. Publication is not proof of legal service or a substitute for a lawful decision.
- Deferred: independent second-person approval, amendments or appeals, evidence-level finding narratives, formal signed documents, delivery receipts and end-to-end acceptance testing. Existing records were not changed.

## Succession decision appeals — incremental milestone

- Verified self-linked hearing participants may submit one appeal per published decision and person, with grounds and an optional evidence statement, from the succession inbox.
- Authority administrators can review appeals and record an upheld, amended, reversed or referred-back outcome with reasons. The original decision publisher cannot record the appeal outcome.
- Submissions and outcomes are recorded in an append-only workflow history. The appellant receives an in-app outcome notification and can view the result.
- Original decisions remain unchanged. Appeal outcomes do not automatically alter land allocations or implement amended terms.
- Deferred: configurable statutory deadlines and eligibility rules, appeal hearings, file attachments, independent reviewer assignment, formal service and end-to-end acceptance testing. No legal appeal deadline is enforced by this pilot.

## Appeal hearings and independent adjudication — incremental milestone

- Authority administrators can schedule one hearing per submitted appeal, selecting an active authority administrator other than the original decision publisher as reviewer. The hearing time and venue are visible to the verified appellant, with an in-app notice.
- After the scheduled time, the assigned reviewer can record minutes (including attendance), outcome and reasons. The workflow records an audit snapshot and publishes the appeal outcome. The original decision remains unchanged.
- Hearing adjudication is enforced for appeals with a scheduled hearing. Earlier direct appeal decisions remain supported for appeals without a hearing.
- Deferred: multi-party invitations and attendance registers, evidence submissions for the appeal hearing, rescheduling, reviewer reassignment and conflict declarations, legal deadlines, formal service, implementation of amended land entitlements and end-to-end testing. Minutes are free text, not a verified attendance register. No existing Bafokeng records were changed.

## Appeal hearing participation — rescheduling increment

- Authority administrators can reschedule a scheduled appeal hearing with a new future time, venue and mandatory reason. The prior hearing details and reason are retained in appeal history; the appellant receives an in-app notice.
- Existing adjudicated hearings and land records are unchanged. This is an incremental part of Sections 16 and 18, not completion of the participation milestone.
- Deferred: verified multi-party invitations, attendance registers, appeal evidence submissions, conflict declarations, reviewer reassignment, formal service and end-to-end testing. No production readiness claim.

## Appeal hearing participation — appellant attendance increment

- Verified appellants can accept or decline a scheduled future hearing in the community appeal workspace. Responses may be changed before the hearing; each change is recorded in appeal history.
- The assigned reviewer can record present, absent or excused attendance after the scheduled time. The official workspace displays the response and attendance; the appellant can view their own record.
- The existing hearing scheduling notice serves as the invitation to the appellant. A response is not legal service or proof of attendance. Attendance is not automatically inferred from a response.
- Deferred: additional verified participants and witnesses, separate invitations, conflict declarations, evidence submissions, attendance lock at adjudication, notifications for responses, and end-to-end testing. Existing Bafokeng records were not changed.

## Appeal hearing evidence register — appellant submission increment

- Verified appellants can submit evidence statements and optional supporting references before a scheduled appeal hearing. Submissions are retained against that hearing and recorded in appeal history.
- The assigned reviewer can review each submission once, recording verified, inconclusive or not verified with reasons. The appellant can see the review outcome and notes. Review is not a legal determination.
- Evidence is text and references only; no files are uploaded. Existing decisions and land records are unchanged.
- Deferred: separately verified witness invitations and statements, witness consent, file attachments, conflict declarations, evidence deadlines and end-to-end testing. No production readiness claim.

## Appeal hearing witness invitations — incremental milestone

- Assigned appeal reviewers can invite a verified self-linked person from the same authority before a scheduled hearing, excluding the appellant. The invitation records a reason and the reviewer.
- Invited people can accept or decline in the community witness workspace. Responses and invitations are recorded in appeal history. Reviewers can see the response in the official workspace.
- The official appeal hearings and community appeals pages link to the new workspaces. The person selector currently displays IDs, not names. Invitations are in-app records, not proof of legal service.
- Deferred: independent witness statements, attendance, conflict declarations, invitation notifications, identity verification beyond existing verified self links, name display, attachments and end-to-end testing. No existing Bafokeng records were changed. Vercel deployment and build verification remain outstanding.

## Independent appeal witness statements — incremental milestone

- Accepted, verified witnesses may submit one independent text statement and a mandatory conflict-of-interest declaration before the scheduled hearing. A yes/no declaration and explanation are retained.
- The assigned authority reviewer can assess each statement once as verified, inconclusive or not verified, with reasons. The witness can view the review. Submission and review are recorded in appeal history.
- Witness and reviewer workspaces are linked from the appeal pages. Statement records are restricted to the verified witness and assigned reviewer through database functions.
- Deferred: witness attendance register, handling or escalation of declared conflicts, independent reviewer conflict declarations, attachments, notifications, statement amendments, legal service and end-to-end testing. Review does not establish truth or automatically change a decision. No existing Bafokeng records were changed; deployment and build verification remain outstanding.


## Appeal witness attendance — incremental milestone

- Assigned authority reviewers can record present, absent or excused attendance once for accepted witnesses, with notes and a conflict status (none, pending or resolved). Resolved conflicts require a written explanation; declared conflicts cannot be marked none.
- Attendance records are restricted to the assigned reviewer via database functions and recorded in appeal history. Existing records are unchanged.
- Deferred: conflict escalation and independent reviewer reassignment, resolution of pending conflicts after initial attendance, reviewer conflict declarations, adjudication readiness gates, attendance corrections, notifications and end-to-end testing. Attendance can currently be recorded before the scheduled hearing; verify timing and workflow before production use.
- Migration applied to Supabase; code committed to main. Build and deployment verification outstanding.

## Appeal conflict escalation — incremental milestone

- Assigned reviewers submit a one-time conflict declaration with reasons. A declared reviewer conflict blocks adjudication.
- Pending witness conflicts may be decided as resolved or unresolved by a different authority administrator who is not the witness. Decisions and declarations are audited.
- Adjudication is blocked without a no-conflict reviewer declaration or while declared witness conflicts remain unresolved. Declared witness conflicts must be escalated for independent resolution.
- Workspace: /official/land/appeal-conflicts, linked from witness management.
- Deferred: reviewer reassignment, correction or reconsideration of final declarations and unresolved decisions, full readiness checklist, notifications, and end-to-end testing. Existing historical attendance records are not rewritten; previously recorded declared conflicts may require an independent resolution workflow extension. No existing Bafokeng records were changed. Supabase migrations applied; build and deployment verification outstanding.

## Independent reviewer appointment and reassignment — incremental milestone

- A different authority administrator can reassign a scheduled appeal hearing with written reasons. Candidates must be active authority-wide administrators, excluding the original decision publisher, verified appellant or witnesses, previous reviewers and declared conflicted candidates.
- Previous declarations are retained; replacement reviewers must make their own declaration before adjudication. Hearing responsibility follows the current reviewer.
- Appointment history and appeal audit events retain previous and new reviewers, reasons and actor. Workspace: /official/land/appeal-reviewers, linked from conflict management.
- Deferred: appointment notifications, formal acceptance, full readiness checklist, operational conflict verification and end-to-end testing. Supabase migrations applied and code committed to main; build and deployment verification outstanding. Existing Bafokeng records unchanged.

## Appeal adjudication readiness — incremental milestone

- Added a readiness checklist for reviewer independence, evidence review, witness responses and attendance, unresolved witness conflicts, and scheduled hearing time. The hearing status transition is guarded in the database.
- The checklist is visible in the appeal hearings workspace. Evidence may be inconclusive or not verified if reviewed; readiness does not determine the merits of an appeal.
- Deferred: formal final-decision publication and notification workflow, reviewer acceptance, concurrency and end-to-end testing. Supabase migration applied and UI committed to main; build and deployment verification outstanding. No existing Bafokeng records were changed.

## Formal appeal decision publication — incremental milestone

- Added formal publication by an authority administrator other than the adjudicator, with a publication note, timestamp and audit event. The appellant receives an in-app succession notification.
- Verified self-linked appellants can view published decisions and acknowledge receipt at /appeal-decisions; acknowledgement is audited. Publication workspace: /official/land/appeal-publication, linked from decision appeals.
- Existing adjudicated outcomes may already be visible in the succession inbox; this adds formal notice rather than retroactively withholding them. Family disclosure, delivery receipts, external notifications and inbox navigation integration remain deferred pending consent and access design.
- Supabase migrations applied and code committed to main. Build, deployment and end-to-end verification pending. No existing Bafokeng records changed.

## Appeal implementation register — incremental milestone

- Added an authority-scoped implementation register for published appeal outcomes (upheld, amended, reversed, referred back), linked to the original land allocation.
- An administrator other than the adjudicator records a plan; a different administrator from the planner records completion evidence. Both actions are audited in appeal history.
- Workspace: /official/land/appeal-implementation, linked from decision appeals.
- This is a tracking register only: it does not automatically modify allocations, holders, occupancy or legal rights. Actual controlled land changes, rehearing creation, notification integration and end-to-end testing remain deferred. No existing Bafokeng records changed. Supabase migration applied; build and deployment verification pending.


## Appeal execution authorisation

Implemented: authority-scoped proposal and independent approval register for recorded appeal implementation records, with audit history and a linked official page. Actions are no change, holder change, revoke or refer back. This is authorisation only: no allocation, holder or legal right is changed. Actual execution, outcome/action validation, successor verification, reversals and end-to-end testing remain deferred. Build and deployment verification pending.


## Controlled appeal execution — non-mutating phase

Implemented: independent execution receipts for upheld/no-change and referred-back/referral actions, with matching outcome checks, one receipt per appeal and audit history. The executor must differ from the proposer and approver. No land allocation, holder or occupancy record is modified by this phase. Referral receipt records the action only; it does not open a new hearing. Holder changes, revocations, successor verification, actual referral workflow and end-to-end testing remain deferred. Build and deployment verification pending.


## Controlled succession and holder transfer — reconciliation phase

Implemented: read-only authority-admin reconciliation of holder-change appeal proposals against the original request, allocation and change history. Reports already-applied, changed-since, missing or unapproved records. Existing approved land change requests already update holders and occupancies; this phase deliberately does not repeat those mutations. The check is not proof of successor identity or legal entitlement. Independent successor verification, amended/reversed decision execution, revocation, and end-to-end fictional-data testing remain deferred. Build and deployment verification pending.


## Successor readiness — initial review

Implemented: read-only authority-admin workspace /official/land/successor-readiness, linked from holder reconciliation. Displays proposed person status, verified self-account link, presence of a relationship description and existing reconciliation result. Supabase function deployed; no land records changed.

These indicators are not identity certification, verified kinship or legal entitlement. Independent evidence validation, beneficiary approval, eligibility decisions, controlled execution and end-to-end fictional-data testing remain deferred. Build and Vercel deployment verification pending.


## Independent successor evidence review

Implemented: authority-scoped evidence reference, relationship and eligibility assessments for authorised holder-change proposals. A different administrator can approve or reject with reasons; submission and decision actors and timestamps are retained. Verified self-account link and relationship description are prerequisites; approval rechecks the proposed person and prerequisites. Workspace: /official/land/successor-readiness.

This is an assessment register, not legal entitlement certification or an execution mechanism. No land records changed. Reconsideration of rejected assessments, evidence document verification, legal eligibility rules, beneficiary participation and controlled execution remain deferred. Supabase migrations applied and UI committed to main; build, deployment and end-to-end testing pending.


## Beneficiary participation — successor invitation phase

Implemented: authority administrators can invite the verified proposed successor after an approved evidence assessment, with a message and UTC response deadline. The verified self-linked recipient can submit one consent or objection with reasons at /successor-invitations. Invitations and responses retain actor and timestamp. Admin workspace: /official/land/successor-participation, linked from successor readiness.

This phase covers the proposed successor only, not wider family invitations. Consent is not a legal transfer. Objection resolution, expiry handling beyond response blocking, notifications, family participation and controlled execution remain deferred. No existing land records changed. Supabase migration applied; code committed to main. Build, deployment and end-to-end testing pending.

## Succession family participant register — initial phase

Implemented: authority administrators can nominate an existing person within the same authority for an appeal, recording a relationship and evidence reference. A different administrator can verify or reject the nomination with reasons. The register retains nomination and review actors and timestamps. Workspace: /official/land/family-register, linked from beneficiary participation. Supabase migration applied; UI committed to main.

This is a relationship review register only. Verification does not establish legal entitlement. Family invitations, verified recipient responses, supporting document uploads, objection resolution and readiness blocking remain deferred. No existing land allocations or occupancies were changed. Build, deployment and end-to-end testing remain pending.


---

## Implementation update — 31 December 2026

### Succession family participation and objection resolution

**Implemented in the current build:**
- A community-facing family invitation inbox at `/family-succession-invitations`, limited to verified self-account links for people whose family nomination has been independently verified.
- Family responses: consent, formal objection, or no position, with a statement retained in the succession record.
- Objections require an evidence reference or supporting information. This release records references and written explanations; direct family evidence-file upload is not yet enabled in this workflow.
- An authority administration objection queue at `/official/land/family-objections`.
- Independent objection review: the nominator and the objector cannot review that objection. A reviewer must record a reason and outcome.
- An appeal-level readiness check. Every verified family participant must respond, and all objections must be reviewed before the family participation stage is marked ready.
- Additive database objects only. Existing land allocations, occupancies, succession decisions and historical records are not changed by this milestone.

**Deferred / not yet production-complete:**
- Direct upload and secure retrieval of family objection evidence files.
- Delivery of invitations by configured email/SMS channels (the verified invitation inbox is available; notification delivery remains a separate operational dependency).
- Full end-to-end testing with separate verified family, nominator and independent reviewer test accounts.
- Legal review of authority-specific succession rules and objection outcomes before operational use.

This implementation records participation and process readiness. It does not determine inheritance rights or automatically change land ownership, allocation or occupancy.


## Family succession objection evidence attachments — incremental milestone

Implemented:
- Verified family participants who submitted a formal objection can upload supporting PDF, JPEG or PNG files (maximum 9 MB) to the private `makgotla-land-evidence` bucket.
- Upload preparation is performed through an authenticated database function that checks the response belongs to the signed-in user, the family participant nomination is verified, the response is a formal objection and the objection remains pending review.
- Upload metadata is authority-scoped and records the original filename, MIME type, size, uploader and storage path. File content is checked against its declared PDF/JPEG/PNG signature before upload.
- Storage read access is restricted to the submitting family member and authorised authority administrators. Signed download links are short-lived (five minutes).
- The community invitation inbox and authority objection queue display the uploaded evidence. No family member can read another participant's attachments through the normal application access path.

Deferred:
- Virus/malware scanning and content disarm/reconstruction before operational use.
- Upload replacement/deletion, retention schedules and evidence export controls.
- Independent reviewer testing with separate real test accounts, end-to-end browser testing and deployment verification.
- Legal review of document handling, retention and authority-specific succession procedures.

This is evidence collection and controlled access, not a finding on the truth of evidence or inheritance entitlement. Existing land allocations, occupancies and historical records are unchanged. Supabase migration applied and code committed to main; production deployment and end-to-end verification remain outstanding.


## Succession hearing convening readiness — incremental milestone

Implemented:
- Added a pre-convening checklist for each submitted succession appeal: at least one verified family participant, a response from every verified family participant, and no unresolved formal objections.
- The authority hearing workspace displays the checklist and provides direct navigation to the family register and objection review workspace.
- The schedule form is presented only when all family checks pass.
- The database scheduling function independently enforces the same gate, so bypassing the user interface cannot convene a hearing while family participation is incomplete.
- The post-scheduling adjudication readiness checklist now includes family participation and objection resolution.
- Existing adjudication guard continues to require every readiness check to pass before the hearing can be marked adjudicated.

Deferred:
- A formal notice-delivery register with delivery channel, recipient, timestamp, delivery status and proof of service. Current scheduling retains its existing notification behaviour; it is not a full proof-of-service workflow.
- Hearing venue capacity, quorum and authority-configurable notice periods.
- End-to-end testing with separate authority, appellant, successor and family accounts; build verification and Vercel deployment.

This milestone is procedural workflow control only. It does not determine family entitlement, decide objections automatically, or modify any land allocation, occupancy or holder record. Supabase migration applied and application changes committed to main; production deployment and end-to-end verification remain outstanding.


## Hearing notices and proof of service — incremental milestone

Implemented:
- Added an authority-scoped hearing notice register for the appellant, verified family participants and invited witnesses.
- The issue-notices action resolves recipients from the appeal, family participation register and hearing witness invitations; it does not accept arbitrary recipient IDs from the browser.
- Recipients with a verified Makgotla person-account link are issued an in-app notification. People without a verified account remain pending for manual service; the system does not claim email or SMS delivery.
- Added an authority administration workspace to record manual service with a proof reference or to record a failed delivery with a reason.
- Added a configurable-per-hearing minimum notice period field, defaulting to 72 hours, with a bounded range. This is a product default, not a statement of statutory requirements.
- Adjudication readiness now displays the hearing notice service and minimum notice period check; the adjudication database function independently blocks completion unless a notice register exists, every notice is marked served or acknowledged, and the minimum notice period is met.
- Added authority-scoped read access and security-definer functions with signed-in administrator checks; no public or anonymous execute grants.

Deferred:
- Authority-level notice policy configuration and legal review of notice periods, recipient classes and acceptable proof standards.
- Actual email/SMS provider integration, automated delivery receipts, recipient acknowledgement UI and resend workflow. In-app notification is only issued where a verified account link exists; manual service remains necessary otherwise.
- Separate-account end-to-end testing of in-app notices, manual service and adjudication blocking.
- Build/lint verification and Vercel production deployment.

This workflow records operational service evidence; it is not legal advice and does not certify compliance with any statute or authority-specific procedure. No land allocation, occupancy or holder records were changed. Supabase migration and application files committed to main; production deployment and end-to-end verification remain outstanding.


## Appeal outcome acknowledgement and implementation deadlines — incremental milestone

Implemented:
- The community succession inbox now displays published appeal outcomes and their reasons, sourced from the recipient-visible appeal publication and appeal records.
- A verified recipient can explicitly acknowledge receipt. The database records the acknowledging account and timestamp on the publication record, and marks the corresponding outcome notification as read.
- Acknowledgement is restricted to the verified person-account recipient through a signed-in database function; the client cannot acknowledge another person's appeal.
- Authority administrators can set or update a target completion deadline on an appeal implementation plan. Deadlines are recorded in the implementation history.
- The implementation register displays the target date and flags overdue plans that have not yet been independently recorded as completed.
- The existing independent implementation confirmation and two-person execution authorisation workflow remains in place; no automatic land-record mutation was added.

Deferred:
- Automated reminders and escalations for approaching or missed deadlines.
- Email/SMS delivery and external delivery receipts. The current notice is delivered through the existing in-app notification system.
- A complete event timeline/report export for all decision, acknowledgement, implementation and execution stages.
- End-to-end tests with separate community recipient and authority administrator accounts, build/lint verification and Vercel deployment.

Acknowledgement confirms receipt, not agreement with the outcome or waiver of any right to challenge it. An implementation deadline is an administrative target, not a legal deadline. No land allocation, occupancy or holder record was changed by this milestone. Supabase migration applied and application changes committed to main; production deployment and end-to-end verification remain outstanding.


## Automated appeal reminders and escalations — incremental milestone

Implemented:
- Supabase Cron schedules a daily reminder dispatcher at 07:00 South African time (05:00 UTC).
- Unacknowledged published appeal outcomes receive a reminder after seven days and then weekly while still unacknowledged. Reminders are sent only where the intended recipient still has a verified self-account link.
- Implementation plans receive in-app reminders seven, three and one day before their target date. Plans still incomplete one and seven days after the target date generate escalation notices. Deadline date comparisons explicitly use `Africa/Johannesburg`, avoiding UTC date-boundary shifts.
- Execution proposals awaiting independent approval for at least three days generate weekly escalation notices to active authority administrators with verified self-account links, excluding the original proposer.
- A private dispatch ledger uses a unique authority/appeal/recipient/event key so each reminder stage is issued once. Weekly reminders use distinct age-window keys.
- The notification event catalogue now includes appeal reminder and escalation types. The existing notification inbox displays these messages and allows recipients to mark them as read.
- The dispatcher is a private security-definer function with an empty search path and no execute permission for public, anonymous or authenticated clients.

Limitations / deferred:
- Delivery is in-app only. Email/SMS and external delivery receipts are not configured; pg_net is not installed.
- Reminder intervals are initial operational defaults, not statutory notice periods. Authority-level configurable reminder policies remain deferred.
- Only verified self-linked authority administrators receive administrative escalations. If an administrator has no verified person-account link, the system does not create a notification for that account.
- No existing appeal, land allocation, occupancy or execution decision was modified by the migration. The dispatcher creates notifications only when an eligible reminder condition is met.
- Build/lint, separate-account end-to-end tests and Vercel deployment remain outstanding.


## Appeal lifecycle timeline and reporting — incremental milestone

Implemented:
- Added an authority-admin-only lifecycle timeline for all appeals or one selected appeal.
- Timeline combines appeal submission and history, hearing creation/adjudication, notice issue/service/acknowledgement, evidence submission/review, witness invitations/responses/statements/attendance, reviewer conflict declarations/reassignments, conflict reviews, outcome publication/acknowledgement, execution proposal/approval/receipt, implementation planning/completion, and automated reminder dispatches.
- Added CSV export using the same authority-scoped database function and authenticated administrator session.
- The database function checks the authenticated user and active authority-admin appointment. It is not executable by anonymous or public roles.
- Evidence and witness statement contents are not reproduced in the timeline; the view shows workflow metadata and review events only. The CSV follows the same boundary.
- Timeline timestamps are displayed in South African time. No case records or land records were modified.

Limitations / deferred:
- The current export is a CSV event log, not a signed evidentiary bundle or certified report.
- Actor identities are represented by user IDs; an authorised identity directory can resolve names in a later milestone without broadening personal-data access.
- The timeline assembles existing records. Historical events that were never written to source tables cannot be reconstructed.
- Build/lint, separate-account end-to-end tests and Vercel deployment remain outstanding.


## Appeal case references and working reports — incremental milestone

Implemented:
- Added authority-scoped case references in the format APL-YYYY-000001. Existing appeals were backfilled deterministically per authority and submission year; new appeal inserts receive the next reference through a concurrency-safe counter and trigger.
- Added a printable case report for authority administrators, combining appeal particulars, authority details, hearings, notice service metadata, family participation, family-response attachment metadata, hearing evidence references, publication and implementation status, and the lifecycle chronology.
- Added navigation from the appeals register and filtered timeline to the case report.
- The report deliberately omits attachment storage paths, signed URLs, family statements, and hearing evidence statement contents. It lists attachment metadata only.
- The report is explicitly labelled UNSIGNED / NOT CERTIFIED and includes blank preparation and authorisation fields. Browser printing is the current output method; no PDF package or signing infrastructure was introduced.

Limitations / deferred:
- Case reference format is a Makgotla operational identifier, not a statutory or authority-approved numbering standard. Authority-level prefix and numbering policy configuration remains deferred.
- The report is a printable HTML working record, not a tamper-evident PDF, certified copy or digitally signed record. No signature, seal, certificate validation or immutable report snapshot is implemented.
- Document index currently covers family-response attachments and hearing evidence references. Other succession evidence attachments remain accessible through their existing workflows and are not duplicated here.
- Build/lint and separate-account end-to-end verification remain outstanding. No production appeal, land, hearing or attachment records were changed beyond backfilling the new case reference column. No Vercel deployment was made.

This milestone supports appeal file organisation and review. It does not determine evidence admissibility, inheritance entitlement or the legal effect of an appeal outcome.


## Succession document integrity and audit controls — incremental milestone

Implemented in Supabase:
- Added SHA-256 checksum and checksum-recorded timestamp fields to `land_succession_attachments` and `succession_family_response_attachments`.
- Family objection evidence completion now requires a syntactically valid SHA-256 checksum. The upload action computes it from the uploaded bytes using the Web Crypto API.
- Authority-admin succession attachment uploads compute the checksum server-side from the received file bytes and persist it as part of the pending-to-available transition.
- Added private `private.succession_document_audit_events` metadata ledger for document registration and upload completion. The ledger records uploader/actor, authority, source row, storage metadata and checksum; it does not store file contents.
- Added database triggers to block deletion and to make an available document's metadata immutable. A replacement must be represented as a new document record; in-place overwrite is not supported.
- Removed the legacy one-argument family attachment completion RPC so callers cannot bypass the checksum requirement. The two-argument RPC is authenticated-only.
- Appeal case report now displays available family attachment checksums and when they were recorded.

Security / integrity boundaries:
- Storage bucket remains private. Existing insert/read policies remain in place; no public access or replacement/upsert permission was added.
- SHA-256 is calculated by the application at upload time and recorded in the database. This is a checksum for later comparison, not an independent server-side re-read/verification of the stored object and not a digital signature.
- Historical attachment records are retained and have no retroactively generated checksum. Their checksum fields remain null.
- Malware scanning, retention schedules, legal holds, immutable object-lock storage, and a user-facing replacement/version workflow remain deferred. New replacement files must be added as separate records; no delete or overwrite mechanism is exposed.
- No existing document rows or file objects were modified. No Bafokeng/demo records were seeded or changed.

Testing / deployment:
- Database migrations applied. Application code committed to `main`; build/lint and separate-user upload tests remain outstanding. There are no active authority-admin memberships in the database, so the authority-admin upload flow cannot currently be exercised end-to-end.
- No Vercel deployment was triggered.


---

## Makgotla stabilisation assessment and requirements traceability — 31 December 2026

This section supplements the original functional requirements and all preceding implementation notes. It does not replace, shorten or reinterpret the original requirements. Status describes the repository and connected Supabase environment inspected on 31 December 2026; a database object or route alone is not proof of an end-to-end completed workflow.

### Assessment method and evidence

The assessment compared:
- The requirements in Sections 1–20 of this document.
- The current GitHub `main` tree, application routes, server actions, shared access helper and dashboard navigation.
- The connected Supabase migration history, schema inventory, RLS/policies, function privileges, storage bucket and storage object policies, cron schedule and security/performance advisors.
- The latest Vercel project and deployment metadata.

The assessment was read-only. No application data, authority records, memberships, appointments, files, storage objects or deployment settings were changed.

### Requirements-to-delivery matrix

| Reference requirement | Current evidence in repository/database | Status at assessment |
|---|---|---|
| Section 2 — Community portal and governance administration | Registration/authentication routes; official access flow; community service routes; official dashboard and admin routes | Partial. The two environments exist, but neither represents the complete functional scope in Section 2. |
| Section 3–4 — People, families, households and worked family scenarios | People, family, household, guardian, Losika, family participation and person-account linking routes/tables | Partial. Strong identity/family foundation; family payments and the full family work-queue scenario are not complete. |
| Section 5 — Configurable organisational structure | Traditional authorities, governance units, councils, committees and governance body records | Partial. Structure records exist; a complete authority-managed structure designer and configurable terminology/hierarchy experience is outstanding. |
| Section 6 — People, employees, officials and appointments | People, leadership offices, appointments and authority membership records | Partial. Appointment foundations exist; full workforce administration, assignments, acting appointments, expiry and replacement workflows need completion and acceptance tests. |
| Section 7 and 15 — Roles, permissions, scope and permission catalogue | Permission catalogue/platform permission structures exist; official access helper recognises fixed `authority_admin` and `governance_official` role codes; dashboard navigation is hard-coded | Major gap. Authority-defined roles, permission assignment, scoped `can()` evaluation, dynamic navigation and consistent server/database enforcement are not yet a complete platform capability. |
| Section 8 — Burial, graveyard, Mabitla and Diphiri | No complete burial/graveyard workflow or grave-location map identified in the current application routes | Not implemented as an operational module. |
| Section 9 — Meetings, gatherings and events | Governance meeting/resolution schema and governance routes exist | Partial. Meeting administration, attendance, agenda, minutes, publication and follow-up must be validated as one complete workflow. |
| Section 10 — Newsletters, notices and community/lekgotla chat | Announcements navigation and notification infrastructure exist; appeal reminders are delivered in-app | Partial. A governed communication product, newsletter publishing, chat, moderation and configurable delivery are outstanding. |
| Section 11 — Operational modules | People/family, governance, community service, land and succession capabilities have implementation evidence | Partial overall. Finance, livestock, initiation, burial, lekgotla case management and full workforce management remain outstanding. |
| Section 12.1 — Configurable applications and forms | Proof-of-residence, land and succession-specific application flows exist | Partial. Forms, workflow stages, reviewers and rules are still largely domain-specific; a reusable authority-configurable application/workflow engine is outstanding. |
| Section 12.2 — Document management | Private evidence bucket, attachment metadata, upload policies, SHA-256 recording and immutable available-document metadata | Partial. Independent stored-object checksum verification, version lineage/replacement, malware scanning and retention/legal-hold controls remain outstanding. |
| Section 12.3 — Configurable workflows | Specific land, succession and appeal workflows with readiness checks, decisions, notices, reminders and escalation | Partial. The specific workflows are substantial; the generic workflow designer and authority-configurable stage/routing engine are not complete. |
| Section 12.4 — Proof of Residence first complete workflow | Community and official proof-of-residence routes and database workflow exist | Partial pending acceptance. The full submit-to-review-to-approval-to-issue-to-notification-to-member-retrieval scenario has not been demonstrated with separate test identities. |
| Section 13 — Security, privacy, tenant isolation and audit | Server-side official verification; RLS on application tables; private schema; numerous scoped functions; storage policies; audit tables | Foundation present; production assurance outstanding. Cross-authority negative tests, role/scope tests, function-by-function review and full audit coverage are required. |
| Section 14 — Platform versus authority administration | Separate platform and authority access paths and navigation concepts | Partial. Platform administration and authority configuration are not yet complete operational products. |
| Section 16–17 — Architecture and technology stack | Next.js, React, Supabase SSR and PostgreSQL implementation | Foundation present. Migration reproducibility and automated quality gates require remediation. |
| Section 18 — Acceptance test | No tracked automated test suite or CI workflow was found in the repository inventory | Not demonstrated. Acceptance tests must be implemented and run. |

### Stabilisation findings requiring action

#### S1 — Migration history is not reproducible from the repository (critical)

At assessment, the connected Supabase project reported 120 applied migration-history entries, while the repository contained 20 SQL migration files. The 20 tracked filenames did not account for 120 recorded versions. In particular, the foundational schema and many earlier migrations applied to the live project are not present as matching migration files in the current repository.

This means a fresh environment cannot currently be assumed to be reproducible from the checked-in migration directory. It also makes future schema changes harder to review and increases the risk of drift between environments.

Required remediation:
- Preserve a verified database schema baseline and recover the missing migration history from trustworthy Git history or controlled schema extraction.
- Do not fabricate historical migrations or mark unknown migrations as applied.
- Compare the reconstructed baseline with the live schema before any adoption.
- Establish a clean-environment replay test and document any intentionally external/bootstrap-managed objects.
- Keep the connected production-like database unchanged while reconstructing and testing the baseline.

#### S2 — Authorization remains partly hard-coded (critical)

The shared official access helper currently returns fixed role codes and selects between `authority_admin` and `governance_official`. The dashboard also contains static navigation arrays. This is not yet the authority-managed role and permission model required by Sections 7 and 15.

Required remediation:
- Design a permission decision contract with explicit authority and governance-unit scope.
- Inventory every protected page, server action, RPC and storage operation.
- Move access decisions to a shared server-side authorization service and corresponding database enforcement.
- Retain platform-level privileges as a separate administrative boundary.
- Migrate gradually with compatibility tests; do not remove existing access checks until equivalent or stronger checks are proven.

#### S3 — Private-schema RLS is incomplete (high)

The Supabase security advisor reported six private tables without RLS:
- `private.platform_permission_catalog`
- `private.platform_admin_permissions`
- `private.platform_permission_templates`
- `private.appeal_reminder_dispatches`
- `private.appeal_case_reference_counters`
- `private.succession_document_audit_events`

The inspection found no direct `anon` or `authenticated` schema usage/table SELECT grant for the private schema in the queried privilege checks. This reduces direct Data API exposure, but RLS remains recommended defence in depth.

Required remediation:
- Review owner/definer access paths and intended service access for each table.
- Enable RLS with policies only where direct role access is actually required.
- Keep private internal ledgers/counters inaccessible to ordinary clients.
- Re-run security advisors and verify all intended privileged functions after changes.

Nine Makgotla application tables also have RLS enabled but no table policies. These appear consistent with an RPC-only access pattern in some cases; their intended access path must be documented and tested before adding policies or grants.

#### S4 — Automated test and CI coverage is absent (critical)

No tracked test/spec files or GitHub Actions workflow were found in the inspected repository tree. The package scripts expose build and lint, but no test command. Previous project notes record a successful build and known lint failures at that earlier revision; neither is a substitute for verifying the current commit.

Required remediation:
- Add repeatable unit/integration tests for authorization and sensitive workflow invariants.
- Add negative tests for cross-authority access, wrong-user access, expired appointments, forged identifiers, reviewer conflicts and storage path substitution.
- Add a clean build, lint, type-check and test CI workflow.
- Make test results visible on commits before production promotion.
- Use synthetic fixtures only; do not mutate existing demonstration or authority records.

#### S5 — Storage controls are narrow and document assurance is incomplete (high)

The `makgotla-land-evidence` bucket is private. The inspected storage policies allow authenticated insert/select only when matching pending/available application or attachment records and the relevant applicant/authority checks pass. No delete or update policy was found in the inspected policy set. This is a useful least-privilege foundation.

Outstanding controls include independently re-reading and hashing stored objects, append-only version lineage, replacement reason and parent linkage, malware scanning integration, retention schedules and legal holds. The existing SHA-256 is an upload-time checksum and must not be described as independent stored-object verification.

#### S6 — Production deployment is behind the repository (high)

The latest Vercel deployment inspected was READY but referenced commit `ec5b32b`, while the current GitHub `main` contains later changes, including succession document-integrity controls. Those changes were not confirmed on the production deployment at assessment. The Vercel project also reported `live: false`; this metadata should be reconciled with the intended production domain and project configuration before any release.

No deployment was triggered during this assessment.

#### S7 — Operational acceptance has not been completed (high)

The connected database did not provide a usable active authority-admin test path for exercising the complete official workflows at assessment. Existing test authority and account records must be inspected and used only through their intended appointment process. Do not grant appointments or seed authority data solely to make a test pass.

Required remediation:
- Maintain controlled test identities for platform admin, authority admin, scoped governance official, community member, family participant, reviewer and witness.
- Use a clearly identified fictional test authority in a non-production test environment.
- Test complete workflows from submission to outcome and recipient retrieval.
- Record expected results, actual results and evidence for each test.

#### S8 — Product status documentation has drifted (medium)

Section 19 predates substantial work recorded in later implementation notes and is no longer an accurate standalone summary. It remains preserved as historical context. This matrix is the current consolidated status assessment and must be updated as features are verified.

### Stabilisation acceptance criteria

The stabilisation milestone is complete only when all of the following are evidenced:

1. The checked-in schema baseline can create a clean test database and replay all required migrations in order.
2. The live database schema and repository migration state have a documented, explainable relationship.
3. Every protected route and server action has an identified authorization check and scope.
4. The permission decision contract is documented and its migration plan is agreed before the configurable RBAC implementation is considered complete.
5. Private-schema access and the nine RPC-only application tables have documented access models and passing tests.
6. Storage policies and sensitive document flows pass positive and negative access tests.
7. Build, lint, type-check and automated tests pass in CI.
8. The critical workflows pass separate-account end-to-end tests.
9. The production deployment is reconciled to a known commit and a controlled release process.
10. This matrix is updated with evidence and no requirement is silently removed or downgraded.

### Work sequencing

1. Reconstruct and verify migration baseline and schema reproducibility.
2. Build the automated quality gates and test harness.
3. Complete the authorization inventory and shared permission contract.
4. Remediate private-schema and RPC-only access models using tested, least-privilege changes.
5. Complete storage and document assurance controls.
6. Run separate-account end-to-end acceptance tests.
7. Reconcile deployment and release process.

### Scope and data protection

This assessment did not change application records, authority records, memberships, appointments, land allocations, succession cases, documents, storage objects or deployment configuration. It did not create fictional authority data or promote any user to an administrative role. The original requirements in Sections 1–20 remain intact.


### S9 — Migration source recovery investigation (31 December 2026)

A direct comparison was performed against the connected Supabase project's migration ledger and the GitHub repository's recursive `main` tree.

Verified findings:
- Supabase reports 120 migration-history entries, from `20261205080129_init` through `20261231192047_remove_legacy_family_attachment_completion`.
- The live ledger is distributed across seven dates: 5 December (1), 6 December (4), 7 December (28), 8 December (25), 9 December (7), 23 December (26) and 31 December (29).
- GitHub `main` contains 20 SQL files under `supabase/migrations/`.
- None of the 20 repository filenames has an exact version-ID match with the 120 live ledger entries. This is a filename/version mismatch, not proof by itself that every SQL statement is missing; source contents still require semantic comparison.
- GitHub's commit history for `supabase/migrations/` contains 21 commits, with the earliest reachable path commit dated 23 December 2026. No earlier migration files for the 5–9 December foundation were found in the reachable path history.
- The current live schema inventory reports 81 tables, 146 functions, 112 non-internal triggers, 167 policies, 315 indexes and 6 extensions across `makgotla`, `private` and `public`.
- The repository's 20 migration files therefore cannot, on their own, demonstrate a complete replay of the live schema.

Recovery-source review:
- The GitHub repository history is a trustworthy source for the migration files actually committed there, but it does not contain the early December migration directory.
- The Supabase migration ledger is trustworthy for version/name/order metadata, but it does not contain the SQL bodies of those migrations.
- Prior project conversation retrieval surfaced one earlier standalone SQL artifact concerning `private.has_authority_access()` and `private.has_unit_access()`; it did not recover the original SQL bodies or migration IDs for the 5–9 December migration set.
- No missing migration has been fabricated, renamed, marked as applied or replayed. No schema or data changes were made during this investigation.

Recovery decision:
1. Continue searching reachable repository history and prior project artifacts for exact original SQL. Do not infer SQL from migration names.
2. Treat the live database as the authoritative source for the current schema state, but not as proof of historical migration contents.
3. If exact historical SQL cannot be recovered, create a clearly labelled, reviewed **current-state baseline** from a schema-only extraction of the live database. Do not represent that baseline as the original 120 migrations.
4. Validate the baseline by replaying it into a separate clean database/environment, then compare tables, constraints, indexes, functions, triggers, policies, grants, extensions and required Storage configuration.
5. Preserve the existing production-like database and its migration ledger. Do not use migration repair or history edits to disguise missing source.
6. After baseline adoption, maintain forward-only, timestamped migration files in Git for every subsequent schema change.

Status: investigation confirms the reproducibility gap and identifies the limits of recoverable Git history. Baseline extraction, clean-environment replay and schema equivalence testing remain outstanding.


### S10 — Full project, module and deployment reconciliation (31 December 2026)

This update reconciles the canonical requirements, GitHub `main`, live Supabase, and Vercel. It does not replace or remove Sections 1–20 or earlier implementation notes.

#### Repository and product alignment

Verified on GitHub `main`:
- The application is a Next.js App Router project using React, Supabase SSR and PostgreSQL.
- There are 45 `page.tsx` route files under `src/app` at this snapshot.
- There are 20 checked-in SQL migration files under `supabase/migrations`.
- No tracked test/spec files and no `.github/workflows` CI workflow were found.
- `package.json` exposes `dev`, `build`, `start` and `lint`; it has no test or type-check script.
- `README.md` was still the generic create-next-app starter document at the time of inspection.
- `vercel.json` explicitly sets `git.deploymentEnabled: false`; Git pushes are therefore not expected to auto-deploy through the normal Vercel Git integration.

The original product direction remains intact: a reusable, configurable operational management platform for traditional authorities, with separate community and governance-administration experiences. The current code has meaningful implemented slices, but it is not yet the full ERP-like platform described in Sections 1–18.

#### Implemented application slices verified in the route tree

The repository contains application routes for:
- Authentication, registration, password recovery and official access.
- Community land applications and land-change requests.
- Community proof-of-residence service.
- Family participation, succession inbox, succession appeals, witness participation and successor invitations.
- Official people, household, family, guardianship, Losika, leadership, councils, registrations and resolutions.
- Official land/PTO, succession, evidence, hearings, reviewer conflicts, witnesses, notices, decisions, publication, implementation, execution, case records and lifecycle reporting.

These are real application code paths, not merely database table names. However, route presence alone does not prove complete permissions, end-to-end functionality or acceptance. The current official portal still describes six top-level governance modules as "Soon"/"In preparation". Its authority-admin overview exposes links to selected existing routes, but the main dashboard navigation remains incomplete. The separate `src/components/official/official-dashboard.tsx` contains local state navigation that changes the active heading without routing to module pages; its actual usage must be verified before replacing or removing it.

#### Major requirements not yet delivered as complete modules

The following requirements remain absent or materially incomplete relative to the original reference:
- Authority-configurable role creation, role-permission assignment, user-role assignment and fine-grained authority/unit/record scope. Official access still uses fixed role codes `authority_admin` and `governance_official`.
- A complete organisation structure builder and historical structure versioning.
- Full employee/workforce management, acting appointments, leave cover and assignment queues.
- Complete configurable forms, work queues, workflow stages, assignment, escalation and service/fee configuration as reusable platform capabilities.
- Finance, levies, fees, contributions, fines, payments, reconciliation and receipts.
- Burial, graveyard/Mabitla, Diphiri and grave mapping.
- Livestock and grazing.
- Initiation administration with appropriate sensitivity controls.
- General Lekgotla dispute/case management.
- Full meetings, gatherings and events management.
- Newsletters, general announcements, community/lekgotla messaging and external notification delivery.
- A complete authority administration workspace, platform administration workspace, reporting suite and audit viewer.

The above are not silently removed from scope. They remain required product work, not features that should be inferred complete from partial database objects or dashboard labels.

#### Live database snapshot

Read-only checks against the connected Supabase project found:
- 120 migration-history entries versus 20 repository migration files; no exact filename/version-ID matches.
- 81 tables, 146 functions, 112 non-internal triggers, 167 policies, 315 indexes and 6 extensions across the inspected `makgotla`, `private` and `public` schemas.
- Two authority records, both in `setup` status; one authority membership; one user profile.
- Zero people, households, land allocations, land-change requests, succession appeals and audit events at the time of the count.
- One Storage bucket, `makgotla-land-evidence`, configured private.
- Six private-schema tables have RLS disabled.
- Nine Makgotla tables have RLS enabled but no policies. These may be intentionally RPC-only; their access model must be verified rather than guessed.
- The current security advisor reports 62 authenticated-callable SECURITY DEFINER functions, nine RLS-enabled/no-policy findings, and leaked-password protection not enabled.
- The current performance advisor reports 94 unindexed foreign keys, six auth/RLS init-plan warnings, 168 unused indexes and nine multiple-permissive-policy warnings.
- A privilege check currently reports `USAGE` on schema `private` for `authenticated` as true and for `anon` as false. This must be reconciled with table grants and the earlier privilege inspection; do not assume the private schema is unreachable to authenticated users.

These advisor results are review findings, not proof that each function or policy is exploitable. Every SECURITY DEFINER RPC must be reviewed for identity, authority scope, input validation and intended caller before changing grants. Do not bulk-revoke or bulk-add policies.

#### Vercel reconciliation

Verified Vercel project: `traditional-governance-portal` (`prj_WoSsXHRMJMADQqHMkuP0ROwqgOKp`).
- Latest production deployment is READY, but its source commit is `ec5b32b4cae60c587c2162f93807b92af1fc816e`.
- Current GitHub `main` is `353fcff4fd14b394d71e73c32bf8651173098b94`.
- Production is therefore behind the current repository. The latest succession checksum/audit application changes and subsequent documentation changes are not in the currently aliased production deployment.
- The custom `traditional-governance-portal.vercel.app` domain is verified and attached to the project.
- Vercel project metadata reports `live: false`, despite the latest deployment being READY and aliased to the production domain. This state needs clarification.
- `vercel.json` disables Git deployments. No automatic deployment should be assumed.
- No deployment was triggered as part of this reconciliation. A production release is deferred until the current commit passes build, type-check, lint and functional acceptance gates. This avoids promoting unverified changes or consuming the free-tier deployment allowance unnecessarily.

#### Direction and delivery controls

The project is still aligned with the initial plan. The drift is in delivery sequencing and completion evidence: the succession/appeals workflow has received deep incremental development while core configurable platform capabilities and several major operational modules remain incomplete.

From this checkpoint onward:
1. Keep Sections 1–18 as the product acceptance baseline.
2. Maintain a requirements-to-route/database/permission/test mapping; do not mark a requirement complete because a table or page exists.
3. Finish migration reproducibility before further structural database development.
4. Establish build, type-check, lint and automated test gates before production releases.
5. Repair the actual official navigation and distinguish implemented routes from "Soon" modules.
6. Deliver configurable authorization before adding more modules that depend on it.
7. Keep Vercel production on a known, tested commit; do not promote current `main` until release checks pass.
8. Preserve fictional demo data and all existing records. Do not manufacture appointments, test outcomes or production data.

Status: full reconciliation completed at the inspection/documentation level. The system is **not yet feature-complete or production-verified**. The original product scope remains the target; this update makes the gaps explicit rather than narrowing the plan.


### S11 — Official dashboard navigation repair (31 December 2026)

Implementation committed to GitHub `main`:
- Commit: `5527317078ac782264db21e3cb92a5a56427e597`.
- Updated `src/app/official/page.tsx`, the active server-rendered official portal route.
- Replaced the six generic “Soon” placeholders with a grouped catalogue of 16 links to existing authority-administration routes.
- Groups cover community records, governance structures, land and community services, and succession oversight.
- Added matching desktop sidebar navigation, mobile navigation and dashboard cards. Each card opens its actual route rather than changing a local heading.
- Kept the existing official-access verification, platform-administrator separation, authority context lookup and governance-unit context lookup.
- The dashboard only displays the administration route catalogue to an authority administrator. A scoped governance official sees an explicit explanation that fine-grained module permissions are not yet configured; the dashboard does not imply that this access model is complete.
- The destination pages independently call `verifyOfficialAccess()` and enforce the authority-administrator role before loading authority records. The routes were checked in the current GitHub tree; the 16 destination paths exist.
- No database, storage, membership, appointment, authority or other application records were changed.
- The separate `src/components/official/official-dashboard.tsx` was not replaced: the active `/official` route is implemented directly in `src/app/official/page.tsx`; no evidence was found that the separate component is the live route renderer.

Verification limits:
- Source-level route existence and access-guard inspection completed.
- A full Next.js build, TypeScript check, ESLint run and browser acceptance test have **not** been executed in this environment. The change must not be described as build-verified or production-ready.
- No Vercel deployment was triggered. Production remains on its previously recorded deployment until the current main commit passes release checks.
- The six generic dashboard placeholders are removed from the active authority-admin dashboard, but this does not mean the entire product requirements catalogue is complete. Finance, Mabitla, livestock, initiation, general disputes, configurable RBAC and other outstanding modules remain in scope as recorded in S10.

Next gate: run clean install, lint, TypeScript and production build checks, then perform separate-account browser checks for authority-admin and governance-official navigation before considering a Vercel production promotion.


### S12 — Initial continuous-integration gate added (31 December 2026)

- Added `.github/workflows/ci.yml` on `main` (commit `96335dadb7ddee07bf64a46ddadac237de842cf3`).
- The workflow runs on pushes and pull requests targeting `main`.
- It installs the locked dependencies with `npm ci`, then runs ESLint, `npx tsc --noEmit` and `npm run build` on Node.js 26.
- The workflow has read-only repository permissions and cancels superseded runs for the same ref.
- The GitHub Actions connector did not return a workflow run or commit status for this commit at the time of this note. Therefore the workflow is **added but not yet verified as executing**, and no lint, type-check or build pass is claimed.
- Existing known lint/type issues must be fixed based on actual CI output; do not weaken or skip the checks merely to obtain a green result.

Release status remains unchanged: no Vercel deployment was triggered. The latest Vercel production deployment still references commit `ec5b32b4cae60c587c2162f93807b92af1fc816e`, behind the current `main`. The active `/official` dashboard navigation changes are therefore in GitHub but not yet confirmed in production.


### S13 — CI-driven type and lint stabilisation (31 December 2026)

The first CI execution exposed real repository issues rather than a deployment problem. The findings were used to correct application code; the checks were not disabled.

Changes committed on `main` after the initial CI run:
- Escaped JSX apostrophes in login, official dashboard, family and land pages.
- Removed unused registration catch binding and unused family relationship type.
- Corrected leadership action variable mutability so the review action can select the appropriate update payload while the vacancy action keeps an immutable initial payload.
- Removed render-time `Date.now()` checks from witness and successor invitation pages. The underlying authenticated database RPCs enforce hearing/deadline rules using database time; the UI no longer duplicates those checks during render.
- Replaced explicit `any` annotations with record types in community land, family invitation, family objection, authority land and council workflows.
- Fixed malformed escaped newline sequences in the family objection page.
- Added typed result shapes to holder reconciliation, successor readiness and successor invitation pages.

Verification:
- ESLint passed on commit `81938c42aa47bb6e910a57da387a932dacce6045` after the parsing issue was isolated and corrected in the following commit.
- The TypeScript run on `81938c42aa47bb6e910a57da387a932dacce6045` then reported missing local family-invitation type declarations, implicit result types in holder/successor readiness, and incorrect mutability in the leadership review action. These were corrected in subsequent commits.
- The current source includes those TypeScript corrections, but the complete CI run for the current `main` commit has not yet completed. No TypeScript or production-build pass is claimed until the current run reports success.
- The production build step remains gated behind TypeScript success.
- No Supabase schema, storage, or record changes were made during this milestone.
- No Vercel deployment was triggered. Production remains on the older deployment recorded in S10/S12 and does not yet contain the dashboard repair.

Release gate: obtain a green current-main CI run (lint, type-check and production build), then perform authenticated browser acceptance checks for authority-admin and governance-official accounts. Only then consider a Vercel production deployment.


### S14 — CI release gates green (31 December 2026)

- Current validated source commit: `5f25c5c654bd4c0a57e270cd7168e804f4ddca82`.
- GitHub Actions run: `53030031243` — conclusion `success`.
- Dependency installation: passed.
- ESLint: passed.
- TypeScript check (`npx tsc --noEmit`): passed.
- Next.js production build (`npm run build`): passed.
- No lint suppressions, skipped checks or relaxed TypeScript settings were introduced.
- The workflow concurrency group was versioned to `makgotla-ci-v2` to release the current-main validation run from an older workflow execution that remained stuck in progress without starting job steps. The normal same-branch cancellation behaviour remains enabled for the new group.
- This is source/build validation only. No authenticated browser acceptance tests have yet been performed.
- Vercel production has not been updated. The previous production deployment still references the older `ec5b32b4cae60c587c2162f93807b92af1fc816e` source commit. The dashboard navigation repair and CI fixes are therefore committed and build-verified in GitHub, but not yet confirmed on the live domain.
- No Supabase database, storage, membership, appointment or authority records were changed.

Next release gate: conduct role-specific browser acceptance against a staged build (authority administrator and governance official), confirm the route-level redirects and authority scoping, then promote the tested production deployment. Do not deploy directly to the live domain before those checks.


### S15 — Community portal foundation and authentication correction (31 December 2026)

Implementation committed to GitHub `main`:
- Dashboard route: `src/app/community/page.tsx` (commit `dc915cfc150f1c13979060c9b1e12509cd9f5037`).
- Profile update action: `src/app/community/actions.ts` (commit `e68d637c58b608d16675214829d04628c57e1845`).
- Community sign-in redirect correction: `src/app/(auth)/login/actions.ts` (commit `7c7ab9baca93b9fd7593069f3167ce3bc2b11da9`).
- The member dashboard reads the signed-in user's profile, verified self person-account links, person records, community memberships, linked household records, proof-of-residence applications and land applications. Queries use the authenticated Supabase server client and are constrained to the signed-in user's verified person links.
- Members can update their own display name and phone number. The existing `user_profiles` own-row UPDATE policy was inspected before implementing this action.
- Added mobile bottom navigation with safe-area bottom padding and a desktop sidebar. Links point only to existing community service routes.
- Successful community login now redirects to `/community` rather than the public marketing page.
- No database schema, RLS policy, Storage bucket, authority, membership, appointment or production record was changed.

Verification:
- GitHub Actions run `53031922835` for commit `7c7ab9baca93b9fd7593069f3167ce3bc2b11da9` completed successfully.
- Dependency installation, ESLint, TypeScript and Next.js production build all passed.
- This confirms code/build validation only. Authenticated browser testing against real community accounts has not yet been performed.
- The new dashboard is a first usable portal shell, not completion of Community Portal Section 2.1. Finance/payments/receipts, full notifications, document wallet, announcements/newsletters, messaging, complaints/enquiries, unified service catalogue and the remaining service modules are still outstanding.
- Community identity and household views depend on verified account links and populated person/household records. The live database currently has zero people and households, so populated member data has not been acceptance-tested.

Operational onboarding finding:
- Both existing traditional authority records are still in `setup` status.
- The community registration action deliberately accepts only an authority with `status = 'active'`. Therefore new community registration cannot currently complete against either demo authority. This is a real onboarding blocker, not a build error. Do not change either authority to active until its configuration, governance unit setup and approval to open registration are confirmed.

Security review clarification:
- Six tables in schema `private` have RLS disabled. A direct privilege check found no SELECT or INSERT grants for either `anon` or `authenticated` on those six tables; this differs from the broad wording of the advisor finding that described them as fully exposed. The tables still need a deliberate defence-in-depth review, and authenticated has schema USAGE on `private`. No RLS or grant changes were made.
- Nine RLS-enabled tables have no policies and may be RPC-only. Their intended access paths need verification.
- The advisor still reports 62 authenticated-callable SECURITY DEFINER functions. Review each function's auth, authority scope and input validation; do not bulk-revoke functions.
- Leaked-password protection remains reported as disabled. Performance findings include unindexed foreign keys and unused indexes; address them after access semantics are verified.

Release status:
- Vercel production remains on commit `ec5b32b4cae60c587c2162f93807b92af1fc816e`, not the new community portal commit. No Vercel deployment was triggered.
- The Vercel project reports the latest production deployment as READY but project metadata `live: false`; public health endpoint verification was not completed.
- Supabase remains ACTIVE_HEALTHY. The remote migration history remains 120 entries, while original migration SQL recovery and clean-database replay remain outstanding.
- No production deployment or database mutation was performed during this milestone.

Next delivery sequence:
1. Complete authenticated acceptance of the community dashboard and profile update with a dedicated community test account; resolve the demo authority activation/registration onboarding decision.
2. Build the community service centre and unify application tracking across current services.
3. Complete configurable organisation structure and authority-managed roles/permissions/scope before broadening official module access.
4. Build workforce, workflow and document foundations, then finance/payments/receipts, communication/notifications, Mabitla, livestock, initiation and general Lekgotla cases.
5. Recover/reconstruct migration provenance safely and replay a clearly labelled baseline on an isolated test database.
6. Promote to Vercel only after role-based browser acceptance and health checks.



### S16 — Community service centre and consolidated application history (31 December 2026)

Implementation committed to GitHub `main`:
- Added `src/app/community/services/page.tsx` as a member-facing service catalogue.
- Added `src/app/community/applications/page.tsx` as a consolidated application-history view.
- Updated `src/app/community/page.tsx` to link to the service centre and application history from the dashboard and mobile/desktop navigation.
- The catalogue lists only the three existing member-facing workflows: proof of residence, land / PTO, and invitation-only family succession participation. It explicitly identifies finance/payments, livestock, initiation, burial/graveyard and general Lekgotla case services as not yet available.
- The history page combines the signed-in member's proof-of-residence and land applications, using only verified self person-account links and matching both authority and person IDs. It displays references, category, description, submission date, status and available proof-of-residence certificate details, with links back to the existing service pages.
- The history queries use the authenticated Supabase server client. The live RLS policies were inspected: proof-of-residence reads are restricted through `private.can_access_person`; land application reads are restricted through authority-admin access or `private.can_access_person`. The page also filters results against the signed-in user's verified self-link pairs.
- No database schema, RLS, Storage, authority status, membership, appointment or production records were changed. No fictional records were created.

Verification and limitations:
- The previous main commit `f9d42ca6188bcbfcc3afeceb78409a11113c11e8` has a completed successful CI run `53032056443` (dependency install, ESLint, TypeScript and production build).
- The service-centre and application-history changes are new commits and still require their own full CI run. The GitHub workflow-run lookup had not yet returned a run for the latest application-history commit when this note was prepared; do not infer a pass from the earlier run.
- No authenticated browser acceptance was possible in this milestone. No community test credentials were supplied, and passwords were not guessed or reset.
- Both live authority records remain in `setup`; neither was activated. New registration therefore remains blocked until the authority onboarding decision is made.
- Vercel production was not deployed or changed. The production deployment remains behind current `main`.
- This is a service navigation and consolidated read-only tracking improvement, not a complete member portal. Payment history, receipts, documents, notices, communications, complaints and the other service modules remain outstanding.

Next gate:
1. Obtain a dedicated community test account and approved authority onboarding decision; perform authenticated tests for profile update, verified/unverified identity, service eligibility and application visibility.
2. Confirm this milestone's own CI run is green.
3. Continue with community document access and notification/communication foundations only after access policies and ownership are mapped.


### S17 — Community identity-scope hardening (31 December 2026)

- Reviewed the community dashboard's authenticated data-loading path as the next step toward member acceptance testing.
- Tightened the dashboard's application, person, membership and household-membership result handling so records are retained only when both the authority ID and person ID match a verified self `person_account_links` row for the signed-in account.
- Added the applicant person ID to the dashboard's proof-of-residence and land application selects so the authority/person pair check is based on actual returned row data.
- This is additional application-layer scoping. Existing Supabase RLS remains the primary database access boundary; no RLS policy or database privilege was changed.
- No member records, authorities, memberships, applications, credentials or production settings were modified.
- The code change is committed to `main` at `db267ef1c7e2203082e1b71a313c23f2aadb17d2`. Its GitHub CI run `53033197299` was pending at documentation time; do not treat it as passed until the workflow completes.
- The preceding service-centre/navigation change at `faa25f62b91437880ae0db402d9dab7cf102954c` passed the repository CI workflow `53032985553`.
- Authenticated acceptance is still outstanding: no community test credentials were supplied, and no password reset or account creation was performed. Both test authorities remain in `setup`, and production Vercel remains unchanged.
- Next: complete the CI check; obtain explicit authority-onboarding approval and a dedicated test account; run verified/unverified account, cross-authority isolation, profile update and application visibility tests before a production deployment.

### S18 — Community family records, notifications and document wallet (31 December 2026)

Implementation committed to GitHub \`main\`:
- Added a shared mobile navigation layout for all \`/community\` routes. The five bottom tabs are Home, Services, Applications, Family and Inbox; safe-area spacing is retained. The dashboard's duplicate mobile navigation was removed, and its desktop navigation now includes Family, Inbox and Documents.
- Added \`/community/family\` as a read-only member view of verified person identities, membership references/status, linked household records, household membership relationships, active verified family relationships and verified Losika affiliations.
- Family data queries are based on verified self person-account pairs. Household member rows are limited to household IDs reached through the member's own verified membership. Related person names are rendered only when the authenticated database policies return those people records; otherwise the page explains that details are restricted. Family and household records remain authority-maintained.
- Added \`/community/notifications\` for the existing \`succession_notifications\` inbox. The page filters records by verified authority/person pairs and relies on the existing notification-recipient RLS policies. Members can mark an unread notification as read; the server action rechecks authentication, notification ownership and the verified self link before updating only \`read_at\`.
- Added \`/community/documents\` for issued proof-of-residence certificate references and private land-application supporting files. File URLs are short-lived signed URLs generated only for records returned by the authenticated queries. The page explicitly states that proof-of-residence certificate PDFs are not currently stored/generated by the database.
- Corrected the community profile form's display-name maximum from 200 to 160 characters to match the live \`user_profiles.full_name\` database constraint.
- No database schema, RLS policy, grant, storage bucket, authority, membership, person, household, application, notification, credential or production record was changed. No fictional records were created.

Data model and scope findings:
- The current database has a dedicated succession-notification table, but no general announcement/newsletter, community message, enquiry/complaint, payment/receipt or general service-request tables. The inbox therefore covers succession notifications only; it does not claim to be a complete communications centre.
- The document wallet covers the current proof-of-residence and land evidence records. Certificate PDF generation/storage and a general document repository remain outstanding.
- Community self-registration remains gated to authorities with \`status = 'active'\`. Both existing demo authority records remain \`setup\`; neither was activated as part of this milestone. The RPC \`submit_community_registration\` independently enforces the active-authority rule. Do not bypass this gate or activate an authority without its onboarding approval.
- Family and household pages are read-only. Member self-editing of verified identity, family, household or Losika records is not permitted by the current authority access model.

Verification and acceptance:
- Supabase schema, column definitions, RLS policies and relevant function definitions were inspected before implementing the read paths and notification acknowledgement action.
- The new code requires the repository GitHub Actions workflow (dependency installation, ESLint, TypeScript and Next.js production build) to pass before deployment.
- No authenticated browser acceptance was possible in this milestone because dedicated community test credentials were not supplied. The live authority onboarding gate also remains unresolved. Do not claim member acceptance until an approved test account can exercise verified/unverified identity, family visibility, document access and notification acknowledgement.
- This milestone improves the working member portal but does not complete all of Community Portal Section 2.1. General announcements, email/SMS, community messaging, complaints/enquiries, payments/contributions/receipts, remaining livestock/initiation/burial/Lekgotla services and complete downloadable official documents remain deferred because their current data/workflow foundations are absent.
- No Vercel deployment is performed by this milestone until CI passes and the authenticated acceptance gate is addressed.

Next delivery:
1. Obtain approval for the demo authority onboarding state and a dedicated community test account; then run authenticated acceptance of all member routes.
2. Design the missing community communications, enquiries/complaints, finance/payments/receipts and service-request data models with RLS and auditable workflows. These are additive schema projects and must be handled separately from the unresolved historical migration recovery.
3. Add official certificate generation and general document repository only after authority branding, document numbering, signing/verification and storage permissions are agreed.

### S19 — Community portal CI verification and production release (31 December 2026)

- The initial Community Portal implementation commit \`5feaf6b1764049629e87b63587965bafe81f5e00\` exposed one ESLint immutability error in secure document-link generation. The issue was corrected by collecting signed-link results before updating the page's error state; an unused helper was removed from the family page.
- Final code commit: \`7def9cf70222f833ada2c5ed16085a2f0027ec60\`.
- GitHub Actions run \`53043500072\` completed successfully. Dependency installation, ESLint, TypeScript and Next.js production build all passed.
- Vercel production deployment \`dpl_HWWNAHtxfy5YBKzCeNTuZHRS4ZbV\` completed with state \`READY\`, targeting the production alias \`https://traditional-governance-portal.vercel.app\`. Vercel reported build completion in 19 seconds and assigned the production alias without an alias error.
- The Vercel runtime-log query for errors/fatal events in the first 15 minutes after release returned no matching logs. The external browser inspection endpoint could not access the Vercel site, so this is not a substitute for authenticated browser acceptance.
- The deployment contains the family/household view, succession notification inbox, document wallet and shared mobile navigation described in S18. No Supabase database or production records were changed.
- The portal is deployed, but not yet fully accepted as production-ready: both demo authorities remain in \`setup\`; registration remains blocked by the intentional active-authority check; no dedicated community test credentials were supplied; and the wider Community Portal Section 2.1 capabilities listed in S18 remain outstanding.


### S20 — Controlled community test setup

- With authorisation, activated Makgotla Test Authority only (c69f9dd3-b0fb-4589-8551-408cb8ca0aed). The second authority was not changed.
- Created fictional person TEST-COMMUNITY-001, household TEST-HH-001 and active membership TEST-MEMBER-001. Linked communitytest@orange-juice.co.za as verified self; recorded authortest as verifier.
- Verified the authority status, person/household link, active membership and verified account link by database query. No passwords changed.
- This is test-data provisioning, not authenticated browser acceptance. Login, RLS isolation, registration, applications, documents and mobile behaviour still require end-to-end testing. No application code or deployment changed in this step.


### S21 — Community acceptance checks (partial)

- Ran read-only database checks in rolled-back transactions with the authenticated role and each test user's identity. These are database-level checks, not browser login tests.
- Community test account: one own profile, one verified self link, one visible person, one household, one household membership and one community membership returned.
- Official and authority test accounts: each returned one own profile and one own authority appointment. Platform and superadmin test accounts: each returned one own profile and zero authority appointments (platform appointments are separate).
- Test Authority remains active with one fictional person and household; no residence or land applications exist yet. Authority B remains in setup with no people or households.
- No records changed during these checks. No application code or deployment changed.
- Pending: authenticated browser login, mobile layout, profile editing, application submission and tracking, document downloads, notifications, and full cross-account acceptance. Empty application lists do not demonstrate successful submission. Do not mark S21 complete until these are exercised.


### S22 — Community announcements (initial implementation)

- Added authority-wide announcement, notice and newsletter drafts, publication and withdrawal in the authority administrator workspace. Community members with a verified self link can read published items for their authority through the Inbox's announcements link.
- Added the additive `community_announcements` migration to Supabase and the repository. No existing authority or community records were modified.
- Scope: authority-wide only. Village/ward/unit targeting, per-member inbox delivery and read receipts, scheduled publication, draft editing and configurable permission-catalog integration remain outstanding. Current publishing uses the existing authority-admin access check.
- Acceptance pending: authenticated cross-account isolation, publishing/withdrawal, member feed and mobile browser testing. No production deployment has been made for S22; GitHub CI must pass before release. Do not treat this as a completed communications module.


### S23 — Targeted community communications (initial implementation)

- Authority administrators can assign people to governance units and select a unit or the whole authority when creating an announcement. Unit membership is explicit; targeting does not automatically include descendants.
- Publishing creates per-account delivery records for verified self links at publication time. The community inbox displays delivered announcements and unread status; members can mark them read. Withdrawal removes published content from member visibility.
- Added database migrations for unit memberships, deliveries, publication/withdrawal and read actions, and draft-only editing constraints. No existing community records were intentionally modified; existing published authority-wide announcements, if any, were backfilled with delivery records.
- Limitations: no scheduled publishing, draft editing UI, email/push delivery or configurable permission-catalog integration yet. Membership changes after publication do not alter the delivery snapshot. Audience selection currently lists up to 500 people.
- Acceptance pending: authenticated multi-account publication, targeting, withdrawal, read receipts and mobile testing. CI must pass before deployment. No Vercel deployment performed for S23.


### S24 — Meeting scheduling register (initial implementation)

- Added an authority-admin meeting register using the existing governance bodies and meetings tables. Administrators can schedule meetings with SAST start/end, venue, agenda, type and quorum, and move scheduled meetings to held, postponed or cancelled.
- No database migration or existing records changed. The register is limited to 200 most recent meetings. Postponed meetings cannot yet be rescheduled in this UI.
- Deferred: community calendar, invitations, RSVP, attendance register, quorum calculation, minutes, resolutions and follow-up tasks; configurable permission catalogue integration and authenticated acceptance. No production deployment performed. CI verification required.


### S25 — Meeting invitations and community calendar

- Added authority-admin invitations to scheduled meetings, RSVP register, and a community calendar of invitations for verified self-linked people. Members can accept, decline or mark tentative. Responses are stored per person and meeting.
- Added additive invitation table and scoped database functions; no existing authority records changed. Migrations included in repository.
- Deferred: attendance recording, quorum calculation, reminders, calendar-wide public events, invitation cancellation, and authenticated end-to-end acceptance. RSVP is not attendance. No production deployment performed.

### S26 — Meeting attendance and quorum (initial implementation)

- Authority administrators can record present, apology, absent and excused attendance for active body memberships on the meeting date, using the existing attendance table. RSVP remains separate.
- The register shows distinct present people and compares against the meeting's configured numeric quorum. Zero means not configured. This is indicative: voting eligibility, recusals, proxy rules and historical membership changes are not modelled.
- No database migration or existing records changed. Deferred: minutes integration, formal quorum certification, attendance change history and configurable permission catalogue integration. Authenticated acceptance and CI verification remain pending; no production deployment performed.

### S27 — Meeting minutes and resolutions (initial implementation)

- Authority administrators can save minutes for held meetings, propose linked resolutions and record approved, rejected, deferred or withdrawn decisions. Approved resolutions appear in the existing implementation-action workspace.
- Uses existing meeting minutes and resolution tables; no migration or existing data changes. Decisions are restricted to proposed resolutions in the UI action.
- Deferred: formal minutes approval and version history, voting and recusal rules, amendments to deferred decisions, configurable permissions and authenticated acceptance testing. No production deployment performed.

### S28 — Formal minutes approval and version history (initial implementation)

- Added an authority-scoped minutes version register with draft, submitted, approved and rejected states. Submitted minutes require a different authority administrator to approve or return them; the submitter cannot approve their own version.
- Approval mirrors the approved text to the existing meeting minutes field for compatibility. Existing non-empty minutes are preserved and imported as version 1 drafts; no meeting or community records are deleted or overwritten during migration.
- Deferred: configurable approval roles, meeting-chair/quorum approval policy, digital signatures, attachments, retention rules and immutable database-enforced audit history. Authenticated acceptance and CI remain pending; no production deployment performed.


### S29 — Governance document register (initial implementation)

- Added an authority-scoped governance document register for constitutions, customary instruments, policies, procedures, approved meeting minutes, resolutions, reports and circulars. Records can optionally link to an authority governance body, meeting or resolution.
- Added private Supabase Storage bucket `makgotla-governance-records`, restricted to PDF, DOCX, XLSX, JPEG and PNG files up to 10 MB. Storage object policies use the authority ID in the first path segment and the existing authority-admin access helper; files are not public.
- Added `makgotla.governance_documents` with authority-scoped metadata, reference number uniqueness per authority, version number, effective date, uploader/reviewer fields and draft/submitted/approved/published/rejected/archived states. Authority administrators can upload, submit, approve/return and publish/archive records. Private signed links expire after 10 minutes.
- The register is currently administrator-only. Publishing is a workflow status inside the governance register; it does not expose files or records to community accounts. No existing authority, meeting, resolution, document-wallet, land evidence or community data was changed.
- Limitations: each upload is version 1; replacement/version supersession, digital signatures, immutable review audit, configurable approval roles, retention/legal holds, bulk import, and member-facing publication are deferred. Document records and files have not been populated with test data.
- Supabase schema and bucket were created through an additive migration. CI, authenticated upload/download and cross-authority storage isolation tests remain pending. No Vercel deployment performed.


### S30 — Governance document versioning and audit trail (initial implementation)

- Added immutable version snapshots for governance document files. Existing register entries are backfilled as their current version; each new upload creates a separate version record with its own private storage path, filename, MIME type, size, uploader and timestamp. Earlier file versions remain available through expiring signed links.
- Submitted, approved and published document content/metadata cannot be edited in place. Approved and published records can receive a replacement version; the replacement increments the version number and returns the record to draft for review. Earlier file objects cannot be deleted by authenticated authority administrators. The replacement increments the version number and returns the document to draft for review; it does not overwrite the previous file. Archived documents are read-only.
- Added database-enforced workflow transition checks and protection against silently changing approved/published document identity and content metadata. Added append-only document events for registration, status changes and version uploads, including reviewer identity, timestamp and review notes. Event rows cannot be updated or deleted through the application roles.
- Existing documents were preserved; their current files were registered as the baseline version and a baseline event was recorded. No document content or authority/community records were deleted.
- The document version table is read-only to authenticated application roles; version rows are written by the database trigger. The document event table is read-only to application roles and append-only by trigger. Storage delete permission for authenticated users is removed for this bucket.
- Limitations: the audit trail is append-only for authenticated application roles, not a tamper-proof external archive against database-owner privileges. Review separation-of-duties, digital signatures, checksum verification, retention/legal holds, restore tooling, and configurable approval roles remain deferred. Authenticated multi-account tests, storage isolation tests and CI verification remain pending. No Vercel deployment performed.


### S31 — Governance register search and reporting

- Added authority-scoped server-side search by title, reference and filename, category/status/body filters and 25-record pagination. Filtered CSV export contains register metadata only, not private file paths or signed links. Export is limited to 5,000 matching records and neutralises spreadsheet formula prefixes.
- Export and register remain authority-admin only. No schema or existing data changes. Search accepts letters, numbers, spaces, dots and hyphens; other characters are stripped. Authenticated browser and cross-authority export tests remain pending.


### S32 — Document review decisions

- Approval and return decisions require a signed-in reviewer different from both the original uploader and the current version uploader. Return requires a reason of at least five characters; review notes are stored separately from the document description and included in the existing audit trail.
- Database workflow trigger enforces the decision rule; the administrator interface collects review notes. Existing records are preserved. Configurable approval permissions, a dedicated review queue and authenticated multi-account acceptance tests remain deferred. Two distinct authority administrators are needed to complete review.


### S33 — Governance review queue

- Added authority-admin review workspace at /official/reviews with pending submissions, approved awaiting publication, returned documents and paginated decision history from document audit events. Counts and records are authority-scoped. Decisions use the existing document workflow and database separation-of-duties rule; current version uploader restrictions remain enforced by the database. Dashboard links to the queue.
- No database migration or existing data changes. Document inspection remains in the register. Authenticated multi-account acceptance, current-version uploader UI identification, configurable approval roles and production deployment remain pending.


### S34 — Governance document inspection and version history

- Added authority-admin document inspection at /official/documents/[id], linked from the register and review queue. Displays metadata, current review notes, paginated version history and chronological audit events (newest first), including recorded reviewer comments and actor identifiers.
- Historical files are accessed through existing private storage permissions with 10-minute signed links. Versions and events are read-only; no new database migration or data mutation. Missing records and failed history loads are handled separately.
- Authenticated cross-authority and historical-file acceptance testing remains pending. No production deployment performed.

### S35 — Governance document version submission

- Added replacement file submission from document inspection for approved or published documents. The new version returns to draft, clears current review fields and must be submitted and approved again. Previous files and audit events remain available.
- Uses the existing versioning triggers and private storage; checks the expected version and status before updating to avoid overwriting concurrent changes. No database migration or existing data changes.
- An uncertain upload/update failure may leave an unreferenced file; no automatic deletion is performed. Operational cleanup and authenticated multi-account browser acceptance remain pending. No production deployment performed.

### S36 — Community governance document library

- Added /community/library with authority-linked published documents, title/reference search, category filter and pagination. Verified self links determine the available authorities. The existing publish-to-register action now also makes the current version available in the community library.
- Archiving or replacing a published document removes it from the library; replacement returns to draft and requires fresh approval and publication. Internal history remains in the official workspace. Previously issued file links expire within 60 seconds.
- No schema migration or existing data changes. Community library is for authority-wide publication, not confidential or targeted distribution. Administrators must only publish documents intended for community members. Authenticated acceptance testing and production deployment remain pending.


### S37 — Document acknowledgements

Published versions support optional (default) or mandatory acknowledgement. Verified self-linked people can acknowledge the current version; records retain person, account and timestamp. Authority administrators can configure the requirement and inspect current-version counts and outstanding people. Outstanding uses currently verified self links, not a frozen audience. Prior version records are retained in the database; historical reporting, full pagination, requirement-change audit and authenticated acceptance testing remain deferred. No automatic reminders or enforcement of mandatory acknowledgement yet.


### S38 — Governance document notifications

Publication creates in-app notifications for currently verified self-linked people, including replacement versions. Administrators can manually remind outstanding people for mandatory current versions and view the latest 100 notification records with read status. The inbox shows up to 100 current-version notifications; withdrawn and superseded documents are hidden. No retroactive publication notifications, scheduled reminders, email or SMS delivery. Read status is distinct from acknowledgement. Full history pagination and authenticated acceptance testing remain deferred.


### S39 — Governance document compliance reporting

Authority administrators have a live compliance dashboard for current published versions, mandatory completion rate, verified audience counts, outstanding counts and CSV export. Each document links to its acknowledgement workspace. Counts use currently verified self links and are not frozen publication audiences. Historical acknowledgement records outside current published versions are counted, not historical compliance rates. Unit-level breakdowns, frozen audience snapshots, historical rates, requirement-change audit and authenticated acceptance tests remain deferred. CSV contains aggregate metadata only. No database migration or production deployment.


### S40 — Publication audience snapshots

At first publication after migration, capture the distinct verified self-linked people for that document version. Snapshot report shows current acknowledgement completion against that frozen audience, including superseded versions; this is not a point-in-time completion rate. Requirement changes are recorded with actor and timestamp; latest 100 displayed. Existing publications are not backfilled. Historical as-of rates, snapshot CSV export, unit breakdowns and authenticated acceptance testing remain deferred. No existing community records changed.


## S41 — Governance Compliance Audit & Export (2027-01-01)

Implemented: authority-admin-only historical compliance audit CSV at `/official/compliance/snapshots/export`, linked from the publication snapshot page. The export includes each captured publication audience, acknowledgement totals to date against that frozen audience, outstanding totals, percentage to date, and recorded requirement-change events. The snapshot page now filters all snapshot, audience, acknowledgement and requirement-history reads by the active authority, removes the previous 100-event display limit, and clearly distinguishes current completion from publication-day completion. CSV values are quoted and formula-prefixed values are neutralised. Existing live compliance CSV remains available.

Reference alignment: governance documents, audit trail, reporting and oversight views (Sections 2.2, 7.3 and 8+). This milestone strengthens historical document compliance reporting; it does not implement governance-unit breakdowns because the captured audience does not currently retain a reliable unit-at-publication mapping, nor can it reconstruct acknowledgement state at publication time. Pre-S40 publication audiences and pre-S40 requirement changes are not backfilled. Historical membership and requirement states outside recorded snapshots remain unavailable. Formal signed PDF reports, scheduled distribution, and authenticated multi-account acceptance tests remain deferred.


## S42 — Governance Performance & Oversight Dashboard (2027-01-01)

Implemented: authority-administrator-only `/official/oversight` dashboard with date range (default last 90 days, maximum 366 days), links to underlying registers, and a downloadable CSV at `/official/oversight/export`. Reports meeting status and recorded attendance/quorum, resolutions decided, resolution actions created in the period, overdue and verified actions among that period's actions, published document activity, publication snapshots, acknowledgement activity, and recent audit events. All source queries are scoped to the active authority; the report avoids displaying personal identifiers, IP addresses, user agents or audit detail payloads. Dashboard linked from the official workspace navigation.

Reference alignment: Section 2.2 requirements for meetings, attendance, resolutions, reports, oversight and audit trails. This is an operational activity dashboard, not a governance-quality score. Quorum is measured only where a positive threshold is recorded; a zero threshold is not treated as quorum achieved. Acknowledgement counts are activity volumes, not compliance rates. Action backlog totals are not represented as all-time totals: overdue and verified counts cover actions created during the selected period. The date range is applied to each register's recorded event/creation timestamp. Unit-level aggregation, configurable KPIs, scheduled reporting, PDF reports, and authenticated multi-account browser acceptance remain deferred.


## S43 — Governance Work Management & Accountability (2027-01-01)

Implemented: governance officials have a personal work queue at `/official/my-work`, linked from desktop, mobile and the official overview. The queue resolves only verified self-linked person records for the signed-in official, then shows implementation actions assigned to that person's active, verified governance-body memberships within the current authority. Officials can submit progress, completion (100%), blockers and evidence references. Each update is recorded through the existing database history trigger. Authority administrators retain action assignment and independent completion verification in the resolution implementation register. Verified actions remain read-only.

No schema migration or test data changes. The queue depends on a verified person-account self-link and an active, verified governance-body membership; officials without that mapping see an explanatory empty state. The existing assignment model assigns to a governance-body membership rather than directly to an auth account. Escalation rules, reminders, delegation/reassignment history, work attachments, unit manager review, and authenticated multi-account acceptance tests remain deferred. The existing test authority currently has no governance-body membership rows, so the official test account cannot yet demonstrate a populated assigned-task queue without first establishing a verified fictional appointment. CI and production deployment pending; not deployed.


## S44 — Verified Official Appointment & Work-Queue Test Fixture (2027-01-01)

Implemented in the fictional **Makgotla Test Authority** only. Added one clearly synthetic person record (`TEST-OFFICIAL-001`), one test-only governance body (`test_village_council`, attached to the existing Test Village unit), an active and verified body-membership appointment for `officialtest@orange-juice.co.za`, and a verified self account link from that test official account to the synthetic person. The appointment is dated 1 January 2027 and carries explicit test-only notes/reference `TEST-APPT-001`. The existing `authortest@orange-juice.co.za` test authority administrator is recorded as the verifier/creator. No passwords, real authority data, or existing community test person's links were changed.

Verification query confirmed the person, verified self link, active membership, body and appointment date join correctly under the test authority. The official test account now satisfies the data prerequisites for `/official/my-work`. No implementation actions are assigned yet; the existing test authority has no approved resolution/action rows. No schema migration was required. This is a database test fixture, not a real appointment or production community record.

Deferred: full appointment administration UI and approval workflow; assignment of a synthetic approved resolution action; end-to-end sign-in and browser verification of the personal queue; CI confirmation for the S43 code commit; deployment. The next milestone should exercise the complete authority-admin assignment → governance-official progress update → authority-admin verification lifecycle using only this fictional test authority.


## S45 — System-wide requirements and operational readiness review (2027-01-01)

This review checks the current repository and deployment against the original requirements in Sections 1–20. A route, table, migration or dashboard card is not counted as a complete workflow unless the end-user capture, processing, decision, record history and outcome are implemented and verified.

### Overall conclusion

Makgotla is a substantial working application foundation with implemented community, governance, land/succession and document-management workflows. It is **not yet feature-complete and is not ready to be represented as a fully operational production system for a traditional authority**. Several required operational domains are still absent, and a number of implemented slices have not passed authenticated end-to-end acceptance with separate community, authority-admin and governance-official accounts.

### Requirements coverage matrix

| Reference requirement | Current status | Evidence / remaining work |
|---|---|---|
| Community account, login and profile | Partial | Registration, login, profile display/update and verified person-account linking exist. New registration requires an active authority; the fictional test authority remains in setup, so onboarding is not end-to-end accepted. |
| Community person and membership records | Partial | Person, membership, household and verified self-link reads exist. Full member self-service editing, verification lifecycle and comprehensive data-quality rules remain incomplete. |
| Households, family relationships, guardians and minors | Partial | Household/family/guardian routes and database foundations exist. Full family relationship verification, representative authority, dependant/minor lifecycle and family-wide permissions are not acceptance-complete. |
| Losika and clan management | Partial | Official Losika and governance routes exist. Full configurable lineage/clan lifecycle and community self-service are not complete. |
| Community service catalogue | Partial | Current catalogue exposes proof of residence, land/PTO and selected succession/family participation workflows. The catalogue is not a configurable service/form builder. |
| Proof of residence | Partial | Member application and official processing/certificate routes exist. The complete reference workflow, including required-document configuration, assignment, review separation, notification, issued-document retrieval and audit, still needs multi-account acceptance. |
| Land/PTO and succession | Partial, advanced domain slice | Application, family participation, objections, evidence, hearings, appeals, decisions, implementation and successor-readiness routes exist. This is not equivalent to a general land-administration product; complete parcel/stand/transfer, registration and cross-role lifecycle acceptance remains outstanding. |
| General applications and configurable forms | Missing as a platform capability | Existing service forms are domain-specific. Authorities cannot yet configure arbitrary application types, fields, required documents, routing and approval stages without code changes. |
| Administrator work queue | Partial | Governance-official personal queue for resolution actions exists. A general employee queue covering new applications, missing information, review, assignment, deadlines and escalation does not. |
| Document wallet and governance library | Partial | Community document wallet/evidence and published governance library, versioning, review, acknowledgements and compliance reporting exist. Full official certificates/letters/receipts wallet and complete storage acceptance remain outstanding. |
| Governance documents and minutes | Substantial partial implementation | Register, private uploads, version history, review separation, publication, acknowledgements, notifications, snapshots and exports exist. Digital signatures, retention/legal hold, full archive/restore and authenticated storage/role tests remain outstanding. |
| Meetings, invitations, attendance and quorum | Partial | Scheduling, invitations, community calendar, attendance and indicative quorum calculation exist. Voting, recusals, proxies, full event management and formal quorum certification are not implemented. |
| Minutes, resolutions and action tracking | Partial | Minutes versions/approval, resolution decisions, implementation actions, official progress updates and admin verification are represented. The complete assigned-official lifecycle still needs authenticated browser acceptance and a populated fictional action fixture. |
| Announcements and notifications | Partial | Authority-wide and targeted announcements, in-app notifications and meeting/document notification flows exist. Newsletters, moderated community/lekgotla chat, email/SMS delivery and full notification preferences are absent. |
| Finance, fees, levies, payments and receipts | Not implemented as a complete module | No end-to-end configurable obligation, payment, reconciliation, refund/query and receipt workflow. No payment provider integration should be assumed. |
| Burial, Mabitla, Diphiri and graveyard mapping | Not implemented | No operational burial register, grave/stand map, Diphiri register/assignments or configured fees and collections. |
| Livestock and grazing | Not implemented | No complete livestock register, permits, movement or grazing workflow. |
| Initiation administration | Not implemented | No restricted initiation application and records workflow. |
| General Lekgotla disputes and complaints | Not implemented as a general case module | Succession appeals are a specialised case workflow. General disputes, complaints, enquiries, submissions, mediation and outcomes remain outstanding. |
| Organisational structure builder | Partial | Governance units, bodies and relationships are represented. A complete authority-managed hierarchy builder with arbitrary levels, historical structural versions and terminology configuration is not complete. |
| Employees, workforce and appointments | Partial | Leadership appointments and governance-body memberships exist. Employee register, leave/acting cover, assignment management and full appointment lifecycle are incomplete. |
| Configurable roles, permissions and scope | Not complete; critical platform gap | Existing account types and route guards provide a foundation, but authority-managed roles and permission-to-role configuration do not yet drive all navigation and operations. The proposed catalogue in Section 15 is not fully implemented. |
| Workflow configuration engine | Not implemented as a general engine | Existing workflows are implemented per domain. Authorities cannot yet configure arbitrary stages, required fields/documents, assignment, approvals, deadlines and escalation rules. |
| Reporting, oversight and audit | Partial | Document compliance snapshots/exports and a governance activity dashboard exist. A comprehensive operational and financial reporting suite, configurable reports and a complete audit viewer are not present. |
| Platform administration | Partial | Platform access is separated from authority access, but authority onboarding, subscription lifecycle, platform account administration and time-limited support access are not a complete operational workspace. |
| Theme and visual design | Improved foundation | Neutral default palette, preset themes and custom primary/accent colours are now available in community and official portal headers. Preferences are browser-local; account-wide synchronisation, complete dark mode and a full design-system accessibility review remain outstanding. |
| Error handling and reliability | Partial | Several pages and server actions handle query/validation failures explicitly. A root route error boundary, global error boundary and not-found experience have now been added. This does not prove every form/action handles every failure or that the system cannot fail. |
| Mobile and desktop UX | Partial | Community has mobile bottom navigation with safe-area padding and desktop navigation; official workspace has responsive desktop/mobile navigation. A full device/browser accessibility and task-based usability test has not been completed. |

### S45 implementation in this commit

- Added a global theme provider and header appearance control. Neutral slate/teal is the default. Presets include Neutral, Ocean, Forest, Plum and Charcoal; users can select custom primary and accent colours. Existing semantic status colours remain distinct from brand colours.
- Theme preference is stored locally in the current browser. It is not a server-side user preference and will not automatically follow the account to another device.
- Added root error.tsx, global-error.tsx and not-found.tsx experiences. Unexpected errors are not exposed as raw stack traces to the user; the retry action is available where Next.js can recover the segment.
- No database schema, storage bucket, authority, person, membership, appointment or application record was changed.

### Deployment and verification status at this review

- GitHub main was updated with the theme foundation and error experiences. The current source commit must be taken from the live branch head, not inferred from an earlier deployment.
- The last verified production deployment observed during this review is READY but references commit 4bf25a10c1dfa8ade55ea37560694d9088edfdac, not the current S43/S44 or S45 source. Production is therefore behind GitHub.
- No Vercel deployment was triggered as part of this review.
- CI for the S45 UI commit was queued at the time of inspection; no pass is claimed until the current head commit's workflow reports success.
- Authenticated browser acceptance with the community, authority-admin and governance-official test accounts remains outstanding. Build success is not a substitute for those tests.
- The repository migration folder still does not reproduce the complete remote migration history (120 remote history entries versus 20 checked-in migration files at the earlier reconciliation). A clean isolated database replay remains a release blocker.
- This review does not certify the security posture or replace a dedicated review of the permission catalogue, RLS, storage access and tenant isolation.

### Release decision

**Status: controlled demonstration / pre-production development. Not yet approved for real authority-wide operational use.**

Before live operational rollout, the next work must prioritise:
1. Reproducible database migrations and an isolated test database.
2. Configurable organisation structure, role/permission catalogue and scoped authorization.
3. Complete general application intake, review, assignment, missing-information and applicant outcome workflow.
4. Finance and payments, burial/Mabitla, livestock, initiation and general Lekgotla case modules.
5. Authenticated end-to-end acceptance for each role and representative workflow, including failure/retry and cross-authority test cases.
6. Current-main CI green, Vercel deployment parity, health checks and a deliberate release/rollback procedure.

No feature in this matrix should be reclassified as complete solely because its route exists.


## S46 — South African date validation consistency (2027-01-01)

- Corrected proof-of-residence applicant date validation to use the Africa/Johannesburg calendar date consistently with the rest of the workflow, rather than comparing the applicant's residence date against the UTC calendar date.
- This prevents a date-boundary discrepancy around midnight South African time.
- No database schema or existing application records changed.
- CI and authenticated browser acceptance for the current head commit must still be checked; this correction does not complete the broader application validation and error-handling backlog.


## S47 — Unified Application Intake Overview (2027-01-01)

### Implemented

- Added authority-admin-only `/official/intake` as a consolidated, read-oriented view across community registration requests, proof-of-residence applications and land/PTO applications.
- Each record is scoped to the authority in the verified official appointment. The page uses the signed-in server Supabase client for service applications and the existing admin-client pattern for pending registration requests.
- Added combined record totals, awaiting-action totals, type counts, applicant/reference/description search, type filtering and status filtering.
- Added links from each item into its existing service-specific processing workflow; the new overview does not duplicate decision actions or bypass the current workflows.
- Added the new module to the authority-admin desktop and mobile workspace navigation.
- Added explicit partial-load error messaging. The page identifies that results are limited to the latest 1,000 proof-of-residence and land/PTO applications and 250 pending registrations.
- No database schema, RLS policy, storage bucket, user account or existing authority record was changed.

### Deferred / limitations

- This is an intake overview, not yet a general case-management engine. Assignment, reassignment, due dates, SLA timers, escalations, saved views, applicant communication and configurable form definitions are not yet unified.
- Existing service workflows continue to own their transitions and validation. Registration requests are shown only while pending; closed registration history is not included in this queue.
- Pagination and server-side search across records beyond the stated limits are deferred.
- Authenticated browser acceptance with authority-admin and community accounts remains required. No successful test submission or decision is claimed by this milestone.


## S48 — Application Intake Queue Usability and Reliability (2027-01-01)

### Implemented

- Corrected the S47 intake page JSX lint failure caused by an unescaped apostrophe.
- Added 25-record pagination after the existing authority-scoped search and type/status filters. Previous/next navigation preserves the active search and filters, and the list reports the visible range and total matching records.
- Kept the existing query limits explicit: latest 1,000 proof-of-residence and land/PTO applications and latest 250 pending registration requests. Pagination does not imply that records beyond those source limits are loaded.
- No database schema, application data, authority records, accounts, or permissions were changed. No Vercel deployment was triggered.

### Deferred / next case-management work

- This milestone does not implement assignment, reassignment, due dates, SLA timers, case notes, applicant requests for information, or applicant notifications.
- Schema inspection confirms the current proof-of-residence application record has no assignee or due-date field; land applications have reviewer fields but no general assignment model. The registration request model likewise has reviewer fields, not an interoperable case assignment record. Reusing the reviewer field as an assignee would conflate assignment with a completed review and is intentionally avoided.
- A proper assignment/case-history model requires a separately designed additive data model and its authorised application workflow. It should be implemented as its own milestone rather than represented by UI-only controls or misleading use of review fields.
- CI for this commit must complete before the milestone can be called build-verified. Authenticated multi-account browser acceptance remains outstanding.


## S49 — Premium Land Application Case Workspace (2027-01-01)

### Implemented

- Added a dedicated authority-admin case workspace at `/official/land/applications/[id]`, linked from the combined intake queue for land/PTO applications.
- Presents applicant and request details, parcel metadata, supporting-document metadata, workflow event history, internal staff notes, and applicant-facing information requests in a consolidated two-column workspace.
- Reuses the existing `land_application_internal_notes`, `land_application_information_requests`, `land_application_events`, and `land_application_documents` records and existing server actions. Internal notes are clearly distinguished from applicant-facing information requests.
- Existing request due dates and response history are visible. Case workspace is authority-scoped and does not expose private file URLs; file access remains in the existing land-document workflow.
- Improved the intake page visual hierarchy, spacing, card treatment, hover feedback, typography and navigation labels.
- No schema changes, data changes, or new accounts. The existing land case workflow is not misrepresented as assignment: assignee/reassignment, official personal application queue, and assignment history remain deferred.

### Deferred / acceptance

- A unified cross-service assignment model, assignment to appointed officials, due dates/SLA for case ownership, reassignment history and personal queue remain future work.
- Browser-based multi-account acceptance is still required. CI and the Vercel deployment result are tracked separately from this source change.


## S50 — Unified Application Assignment and Case Management (2027-01-01)

### Implemented

- Added a shared case-assignment model for proof-of-residence applications, land/PTO applications and pending community registration requests. The model is separate from each service's reviewer, decision and issuance fields.
- Added authority-admin case management at `/official/cases`, with service and ownership filters, unassigned/assigned/overdue views, applicant and reference search, active owner and due-date visibility, and assignment/reassignment forms.
- Assignment candidates are drawn from active, in-date `governance_official` authority memberships in the same authority. The selected official must have an active appointment at the time of assignment.
- Added a transactional assignment operation. Reassignment closes the previous active assignment episode and creates a new one; the unique active-assignment constraint prevents two current owners for the same authority/service/application.
- Added assignment history records containing event type, previous and new assignee, previous and new due date, reason, actor and timestamp. The authority-admin case-management view displays this history.
- Added the governance-official personal case queue at `/official/my-cases`, showing current assignments, service references, assignment reasons, deadlines and overdue indicators. Existing service workflows remain the place where application review and decisions are performed.
- Linked the new case-management workspace from the unified intake page.
- Added additive database migrations for assignment and assignment-event tables, assignment/reassignment transaction and release operation. The tables are service-role operated; no existing application rows were rewritten or seeded.

### Limitations and deferred work

- The first release covers only the three existing intake types: proof of residence, land/PTO and pending community registrations. Other service domains must register their case types as they are implemented.
- The case queue retains the current source query caps: latest 1,000 proof-of-residence, 1,000 land/PTO and 500 pending registration requests. Server-side pagination across the complete historical population is deferred.
- The assignment release database operation exists, but an authority-admin release/unassign control is not yet exposed in the interface.
- Applicant notifications, email/SMS, applicant communication history, general cross-service case notes, configurable SLA policies, automatic escalation/reminders, workload balancing, saved views and attachments are deferred.
- The official queue is a current-assignment view. It does not yet provide progress updates, delegation, acting cover or official-to-administrator handover notes.
- Assignment does not change application status, constitute a review, approve/reject an application or replace existing service-specific decision workflows.
- Authenticated browser acceptance with the fictional authority administrator and governance official accounts remains outstanding. No assignment fixture or real application assignment was created as part of this milestone.
- No Vercel deployment is claimed by this source milestone. CI and deployment status must be checked separately.


---

## S51 — Officials and appointment administration (1 January 2027)

### Implemented in the repository
- [x] Authority-admin-only workspace at `/official/appointments`.
- [x] Authority-defined office title catalogue with code, title, category, description and acting/interim allowance.
- [x] Activate/deactivate office titles without deleting historical appointment records.
- [x] Create appointments for existing active people against same-authority office titles.
- [x] Optional governance-unit scope validated against the same authority.
- [x] Substantive, acting and interim appointment kinds; acting/interim require the office title to allow them.
- [x] Start/end dates and optional predecessor appointment link.
- [x] New appointments enter pending status; a separate verification action activates them.
- [x] Dispute, withdraw pending, dispute active and end active appointment actions.
- [x] Mandatory reason field in the interface for appointment decisions.
- [x] Summary counts and appointment register (latest 1,000 records).
- [x] Dashboard link to the new workspace.
- [x] Existing data preserved; no appointment/person/membership records seeded or changed.

### S51 outstanding
- [x] Basic employee workforce register delivered in S52; full HR management remains outstanding.
- [ ] Contracts, payroll, leave, timesheets and disciplinary processes.
- [ ] Person-to-login invitation and verified account linking from this workspace.
- [ ] Immutable appointment event ledger storing each decision actor, reason and timestamp. The current schema does not persist decision reasons as a dedicated history event.
- [ ] Acting-cover handover, leave cover, delegation and automatic expiry processing.
- [ ] Appointment expiry reminders and escalations.
- [ ] Configurable approval chains and independent reviewer policies.
- [ ] Appointment evidence/document upload and review.
- [ ] Role/permission assignment resulting from appointments. Appointments do not grant access.
- [ ] Search, filters and pagination beyond 1,000 appointments.
- [ ] Multi-account end-to-end acceptance and negative cross-authority tests.
- [ ] Build, lint, type-check, CI and production deployment verification.

### Consolidated implementation checklist against the original reference

A checked item means an implementation foundation or workflow is evidenced in the repository/schema. It does not mean the entire requirement has passed end-to-end acceptance.

| Requirement area | Implemented / evidenced | Outstanding |
|---|---|---|
| Community and governance portals (2) | [x] Separate community and official access experiences; community portal foundation; authority dashboard and administration routes. | [ ] Full service coverage and mobile/desktop acceptance of all workflows. |
| People, households and family (3–4) | [x] Person register, household/family links, guardian and family participation foundations, verified account links, succession family responses. | [ ] Full family payment scenarios, all household changes and complete family workflow acceptance. |
| Configurable structure (5) | [x] Governance units, governance bodies, parent links and body memberships. | [ ] Visual structure builder, hierarchy version snapshots, full terminology configuration. |
| Employees, officials and appointments (6) | [x] Person records; configurable traditional office titles and appointment lifecycle; employee workforce register with employee number, job title, employment type, department/unit, reporting line, dates, status and reasoned employment history. | [ ] Full HR profiles, contract storage and lifecycle, payroll, leave requests/approvals, timesheets, disciplinary workflows, acting-cover/delegation, appointment event ledger, account linking and permission assignment. |
| Roles, permissions and scope (7) | [x] Official access checks, permission catalogue foundations, authority/unit memberships and server-side checks in implemented workflows. | [ ] Authority-defined roles, permission assignment UI, complete scoped authorization engine, dynamic navigation and acceptance. |
| Burial, Mabitla and Diphiri (8) | [ ] No complete operational module evidenced. | [ ] Burial workflow, grave register/map, allocation, Diphiri register/work allocation, fees and reconciliation. |
| Meetings and resolutions (9) | [x] Governance bodies, meetings, attendance, quorum data, minutes and resolution workflow foundations. | [ ] Full lifecycle acceptance, configurable quorum/notice policies, publication and follow-up verification. |
| Communication (10) | [x] Announcements, in-app notifications, targeted communication and reminders. | [ ] Newsletter distribution, community/lekgotla chat, moderation, configured email/SMS and delivery receipts. |
| Operational modules (11) | [x] People/family, proof-of-residence, land/PTO, succession/appeals, unified intake and assignment, governance meetings/resolutions. | [ ] Livestock, burial/graveyard, initiation, general lekgotla cases, finance/levies/payments/reconciliation and full HR management (payroll, leave, timesheets, contracts and disciplinary workflows). |
| Applications/workflows (12.1, 12.3–12.4) | [x] Proof-of-residence, land/PTO and succession workflows; hearings/appeals; unified intake, assignment and personal case queue. | [ ] Generic authority-configurable forms/workflow designer, universal SLA/routing engine and end-to-end acceptance per service. |
| Documents/correspondence (12.2) | [x] Governance document register/review/version foundations, private succession evidence, metadata and upload-time SHA-256. | [ ] Independent stored-object hash verification, malware scanning, retention/legal hold, full replacement lineage and correspondence register. |
| Privacy/access/audit (13) | [x] Server-side official checks, authority-scoped patterns, RLS/private schema foundations, selected audit/event records. | [ ] Complete access assurance and negative tests, audit coverage, documented access model for every RPC/table/storage object. |
| Platform/authority administration (14) | [x] Separate platform/authority access concepts and selected authority configuration. | [ ] Full onboarding, support/billing administration and authority setup/configuration centre. |
| Configuration (15) | [x] Configurable office titles, governance bodies/units and selected workflow/document settings. | [ ] Unified configuration centre for services, fees, roles, permissions, terminology, workflows and notification policies. |
| Architecture/operations (16–17) | [x] Next.js, React, Supabase and PostgreSQL foundation; server-rendered pages and migrations. | [ ] Reproducible full migration baseline, automated quality gates/CI, deployment reconciliation and operational monitoring. |
| Acceptance testing (18) | [x] Selected read-only database checks and prior milestone build/CI evidence recorded. | [ ] Full automated suite, multi-account browser tests, negative role/scope tests and documented sign-off for critical workflows. |

### Overall status
Makgotla has a substantial implementation foundation and several working domain workflows. **It is not yet complete or demonstrated production-ready against the full reference document.** Every outstanding item above remains a requirement. A route or database table alone is not evidence that a complete business process has passed acceptance.

### S51 verification record
- Branch: `main`.
- Existing `traditional_office_types` and `traditional_office_appointments` tables reused; no migration required.
- No database rows inserted, updated or deleted.
- Build/lint/type-check/CI not run by the repository file-commit operation.
- No Vercel deployment triggered.


---

## S52 — Employee workforce register (1 January 2027)

### Implemented in the repository and database
- [x] Authority-admin workspace at `/official/workforce`.
- [x] Employee record linked to an existing active person in the same authority; no duplicate person record is created.
- [x] Employee number unique within the authority.
- [x] Job title and employment type: permanent, fixed term, temporary, contractor or intern.
- [x] Department/governance-unit placement and reporting manager.
- [x] Start date, optional end date and contract reference.
- [x] Employment statuses: pending, active, on leave, suspended and ended.
- [x] Mandatory reason for employee record creation and every update.
- [x] Transactional database functions create/update the employee record and append its event in one database transaction.
- [x] Employment history shows event type, previous/new status, reason, actor identifier and timestamp.
- [x] Search by employee name, employee number or job title; status filter.
- [x] Dashboard link to the workforce register.
- [x] Employment records are separate from traditional office appointments, community membership and login accounts.
- [x] New database tables and functions applied; both new tables contain zero seeded rows.
- [x] Existing Bafokeng and test person records were not modified.

### S52 outstanding
- [ ] Full employee profile with contact, qualifications, skills and next-of-kin details (collect only what the authority requires).
- [ ] Contract document upload, storage, versioning, renewal and expiry workflow; current register stores a contract reference only.
- [ ] Payroll, salary scales, payslips, tax and bank/payment details.
- [ ] Leave types, balances, applications, approvals, calendars and cover arrangements.
- [ ] Timesheets, attendance, shifts and overtime.
- [ ] Performance management, training and disciplinary processes.
- [ ] Employee onboarding/offboarding checklists and equipment/property register.
- [ ] Rehire and multiple concurrent employment/assignment history model.
- [ ] Reporting-line cycle prevention and organisation chart visualisation.
- [ ] Appointment-to-employment links without merging their independent lifecycles.
- [ ] Account invitation, identity linking, configurable roles/permissions and automatic access revocation when employment ends. Employment status does not grant or revoke login access in this milestone.
- [ ] Pagination beyond the latest 500 employee records and 2,000 history events.
- [ ] Multi-account browser acceptance tests, including authority-boundary and manager-selection scenarios.
- [x] GitHub CI passed on code commit `250884d6c023e391cbfc6cf11ece1fbb74e1fe62`: ESLint, TypeScript check and production build all succeeded. - [ ] Authenticated browser acceptance. - [ ] Vercel production deployment.

### S52 verification record
- Branch: `main`.
- Migration: `supabase/migrations/20270101001700_employee_workforce_register.sql`.
- Tables: `makgotla.workforce_employment_records`, `makgotla.workforce_employment_events`.
- Functions: `makgotla.create_workforce_employment`, `makgotla.update_workforce_employment`.
- Database verification confirmed both tables and both functions exist.
- Read-only row counts after migration: 0 workforce records; 0 workforce events.
- No employee data was seeded and no existing person, appointment, membership or authority record was changed.
- The functions use the authenticated authority-admin context and append employment events transactionally.
- GitHub Actions run `53151108196` completed successfully on code commit `250884d6c023e391cbfc6cf11ece1fbb74e1fe62`: ESLint, TypeScript check and production build passed.
- Authenticated multi-account browser acceptance remains outstanding.
- No Vercel deployment triggered.
- No Vercel deployment triggered.

### S52 scope boundary
This milestone implements an employee register and basic employment administration, not a complete HR/payroll product. It does not collect salary, bank, tax or identity-document data. It does not create login accounts, assign application permissions or alter traditional office appointments.


---

## S53 — Employee onboarding and offboarding checklists (1 January 2027)

### Implemented
- [x] Authority-admin-only lifecycle workspace at `/official/workforce/lifecycle`.
- [x] One onboarding checklist and one offboarding checklist per employment record.
- [x] Onboarding covers agreement reference, work eligibility/credentials review, induction, policy acknowledgement, duties/reporting line, equipment issue, separate system-access request and supervisor review.
- [x] Offboarding covers end-date/basis confirmation, handover, records reassignment, property return, outstanding obligations, stakeholder communication, separate access-review request and exit review.
- [x] Each item supports completed or not-applicable outcomes with a mandatory explanatory note.
- [x] Database records checklist opener, item completion actor, timestamps, reasons and checklist completion event.
- [x] Checklist completion is automatic only when every item is completed or marked not applicable.
- [x] Transactional database functions create checklist and items together, and update item/history/completion together.
- [x] Links added from the employee register and authority-admin workspace.
- [x] No employee, appointment, membership, user-account or permission records were seeded or changed.

### S53 limitations and outstanding
- [ ] Checklist templates configurable by authority, employment type, department and role.
- [ ] Contract/evidence uploads, retention and versioning; current checklist records notes only.
- [ ] Employee self-service acknowledgement and manager sign-off.
- [ ] Equipment/property asset register and return reconciliation.
- [ ] Account invitation and verified identity linking.
- [ ] Separately authorised access review/role change workflow; this milestone only records a request and never grants or revokes access.
- [ ] Employment end workflow integration and approvals; checklist completion does not change employment status.
- [ ] Automated reminders, due dates, escalations and reporting.
- [ ] Multiple employment episodes/rehire support.
- [ ] Pagination beyond current employee/checklist/item query limits.
- [ ] Authenticated multi-account browser acceptance and Vercel deployment verification.

### S53 verification record
- Branch: `main`.
- Migration: `supabase/migrations/20270101001800_employee_onboarding_offboarding_checklists.sql`.
- Tables: `makgotla.workforce_lifecycle_checklists`, `makgotla.workforce_lifecycle_items`, `makgotla.workforce_lifecycle_events`.
- Functions: `makgotla.start_workforce_lifecycle_checklist`, `makgotla.update_workforce_lifecycle_item`.
- Migration applied successfully to Supabase project `nveivxtiqaeyxljkxdsn`.
- No checklist or employee rows were seeded.
- GitHub CI and authenticated browser acceptance pending for this commit.
- No Vercel deployment triggered.


---

## S54 — Employee leave management (1 January 2027)

### Implemented
- [x] Authority-admin leave workspace at `/official/workforce/leave`.
- [x] Configurable leave categories with code, name, paid/unpaid and cover-required flags.
- [x] Employee leave balance ledger with opening balance, accrual, adjustment and reversal transactions.
- [x] Available balance calculated from posted ledger transactions; no assumed entitlement or automatic accrual.
- [x] Leave requests for active employees with dates, explicitly entered days and reason.
- [x] Optional cover employee, mandatory for categories requiring cover.
- [x] Reject overlapping pending/approved leave for the same employee; check cover availability against approved leave.
- [x] Approval checks available balance and records a debit transaction atomically with the decision.
- [x] Approval and rejection require a reason; events retain actor and timestamps.
- [x] Links added from workforce register and authority-admin workspace.
- [x] No employee, appointment, membership, account, balance or leave request rows seeded or changed.

### S54 limitations and outstanding
- [ ] Employee self-service submission, viewing and cancellation.
- [ ] Configurable policies by employment type, service length, department and leave year.
- [ ] South African statutory leave entitlements/accrual rules verified against labour law and authority policy; no legal defaults assumed.
- [ ] Working-day and public-holiday calculations; days are explicitly entered.
- [ ] Leave year, carry-over, expiry and negative-balance policy.
- [ ] Manager/acting authority approval chains and delegation.
- [ ] Employee leave calendar, team absence view and cover workload planning.
- [ ] Notifications, reminders and escalation.
- [ ] Payroll, attendance and timesheet integration.
- [ ] Pagination beyond current query limits and detailed balance statement export.
- [ ] Authenticated multi-account browser acceptance and Vercel deployment verification.

### S54 verification record
- Branch: `main`.
- Migration: `supabase/migrations/20270101001900_employee_leave_management.sql`.
- Tables: `makgotla.workforce_leave_types`, `makgotla.workforce_leave_requests`, `makgotla.workforce_leave_balance_transactions`, `makgotla.workforce_leave_events`.
- Functions: `makgotla.create_workforce_leave_type`, `makgotla.record_workforce_leave_balance`, `makgotla.submit_workforce_leave_request`, `makgotla.decide_workforce_leave_request`.
- Migration applied successfully to Supabase project `nveivxtiqaeyxljkxdsn`.
- No leave balances or requests seeded.
- GitHub CI and authenticated browser acceptance pending for this commit.
- No Vercel deployment triggered.

### S53 CI follow-up
- GitHub Actions run `53154698323` completed successfully after the S53 reference document was committed: ESLint, TypeScript check and production build passed.


---

## S55 — Employee attendance and timesheets (1 January 2027)

### Implemented
- [x] Authority-admin attendance workspace at `/official/workforce/attendance`.
- [x] Daily attendance statuses: present, late, absent, remote, field duty, training, rest day and public holiday.
- [x] One attendance record per employee per date, with optional clock-in/out, break minutes and notes.
- [x] Attendance corrections require a reason and append a separate event with actor, timestamp and changed values.
- [x] Authority-admin timesheet workspace at `/official/workforce/timesheets`.
- [x] Employee-specific timesheet periods (up to 93 calendar days) and daily entries.
- [x] Separate regular and overtime hours, work description and optional work location.
- [x] Optional link from a timesheet entry to the matching employee/date attendance record.
- [x] Draft/rejected timesheets can be amended; submitted timesheets can be approved or returned with a mandatory reason.
- [x] Transactional database functions record attendance and timesheet events; approval decisions are retained.
- [x] Links added from the employee workforce register to attendance and timesheets.
- [x] No attendance, timesheet, employee, appointment, membership, account or leave rows seeded or modified.

### S55 limitations and outstanding
- [ ] Employee self-service clock-in/out, timesheet preparation and submission.
- [ ] Configurable work schedules, shifts, rosters, grace periods and working-day rules.
- [ ] Statutory ordinary hours, overtime thresholds/premiums, Sunday/public-holiday calculations and labour-law validation.
- [ ] Automatic attendance/leave reconciliation; approved leave is not automatically marked as absence.
- [ ] Biometric/time-clock/device integrations and location verification.
- [ ] Manager approval chains, delegation and separation of submitter/approver duties.
- [ ] Payroll export/integration, costing, project/task allocation and payslip processing.
- [ ] Calendar views, absence planning, notifications, reminders and escalation.
- [ ] CSV/PDF exports and detailed period statements.
- [ ] Pagination beyond current query limits (500 employee records, 1,000 attendance rows, 500 timesheet periods, 5,000 entries and 3,000 people).
- [ ] Authenticated multi-account browser acceptance and Vercel deployment verification.

### S55 verification record
- Branch: `main`.
- Migration: `supabase/migrations/20270101002000_employee_attendance_timesheets.sql`.
- Tables: `makgotla.workforce_attendance_records`, `workforce_attendance_events`, `workforce_timesheet_periods`, `workforce_timesheet_entries`, `workforce_timesheet_events`.
- Functions: `record_workforce_attendance`, `create_workforce_timesheet_period`, `save_workforce_timesheet_entry`, `submit_workforce_timesheet`, `decide_workforce_timesheet`.
- Migration applied successfully to Supabase project `nveivxtiqaeyxljkxdsn`.
- No attendance or timesheet records were seeded.
- GitHub CI, authenticated browser acceptance and Vercel deployment remain pending for this commit.
- No Vercel deployment triggered.

### S54 CI confirmation
- GitHub Actions run `53156218688` completed successfully: dependency installation, ESLint, TypeScript check and production build all passed.


### S55 CI confirmation
- GitHub Actions run `53157120101` completed successfully on commit `0842d65d20d37e3c00cffff3c935a8eea3dc71af`: dependency installation, ESLint, TypeScript check and production build all passed.


---

## S56 — Employee self-service and timesheet submission (1 January 2027)

### Implemented
- [x] Community portal navigation link to `/community/workforce` (My employment).
- [x] Employee view resolves the signed-in user through a verified `person_account_links` self-link; the employee record is never selected by a client-supplied employee ID.
- [x] Employees can view their own employment summary, attendance history and timesheet periods/entries.
- [x] Employees can submit their own attendance record with date, status, clock-in/out, break minutes, notes and a mandatory reason.
- [x] Employee attendance is limited to present, late, remote, field duty and training; employee absence/rest-day/public-holiday classifications remain administrator-controlled.
- [x] Attendance self-service is limited to today and the preceding seven calendar days. Existing administrator-entered attendance cannot be overwritten by an employee.
- [x] Employees can create their own timesheet periods (up to 93 calendar days), add/edit daily entries, and submit a completed period.
- [x] Employee timesheet entries capture regular/overtime hours separately, work description, optional location and optional same-day attendance link.
- [x] Draft/rejected timesheets remain editable by their employee; submitted timesheets are read-only to the employee and visible in the existing authority-admin timesheet approval register.
- [x] Supervisor approval/rejection remains with the authority-admin workflow; decision reasons are displayed to the employee.
- [x] Employee RLS policies expose only the linked employee's employment, attendance and timesheet records. Employee write policies are limited to their own linked employee and their permitted draft/submission operations.
- [x] Database functions use caller privileges (`SECURITY INVOKER`) and derive the employee from the authenticated user's verified self-link.
- [x] No employee, attendance, timesheet, account-link, appointment, membership or community data was seeded or modified.

### S56 limitations and outstanding
- [ ] Current Supabase data has no workforce employment records, so the employee experience currently displays the unlinked/no-employee state until an authority administrator creates an employee record for an existing person with a verified self-account link.
- [ ] No employee can be linked automatically; authority administrators must maintain the existing verified identity link and employment record.
- [ ] Employee can enter clock-in and clock-out values in one daily submission; separate live clock-in/clock-out actions, device timestamps and offline capture are not implemented.
- [ ] Attendance correction requests for administrator-entered records are not implemented.
- [ ] Supervisor/manager-specific approval routing and separation of duties are not implemented; approval uses the existing authority-admin workflow.
- [ ] Employee leave self-service, leave balance viewing, leave requests and leave-to-attendance reconciliation are not included.
- [ ] Notifications, reminders, escalation, payroll integration and statutory-hours/overtime calculations remain outstanding.
- [ ] Multi-employment/multi-authority employee account selection is not yet implemented; current self-service selects the latest eligible linked employment record.
- [ ] Pagination beyond current employee page query limits, CSV/PDF export and authenticated multi-account browser acceptance remain outstanding.
- [ ] GitHub CI and Vercel deployment verification remain pending for this commit. No Vercel deployment triggered.

### S56 database changes
- Migrations: `supabase/migrations/20270101002100_employee_self_service_attendance_timesheets.sql` and `supabase/migrations/20270101002200_limit_employee_attendance_self_service_window.sql`.
- Follow-up database policy migration restricts employee attendance insert/update to the same rolling seven-day past window and today as the employee UI.
- Added employee-self RLS policies to the existing workforce employment, attendance, attendance-event, timesheet-period, timesheet-entry and timesheet-event tables.
- Added invoker functions: `employee_record_attendance`, `employee_create_timesheet_period`, `employee_save_timesheet_entry`, `employee_submit_timesheet`.
- No new employee or attendance records were seeded.

### S56 CI confirmation
- GitHub Actions run `53158056241` completed successfully on commit `eef611c8e8d3fed78dcd2341ecf86c823f6bda02`: dependency installation, ESLint, TypeScript check and production build all passed.
- Follow-up date-window policy migration applied successfully to Supabase; employee RLS policies and invoker function definitions were confirmed in the database.
- Authenticated employee browser acceptance remains outstanding because the connected database currently has no workforce employment records.


---

## S57 — Employee leave self-service (1 January 2027)

### Implemented
- [x] Employee leave workspace at `/community/workforce/leave`, linked from My employment.
- [x] Employee identity is resolved through the existing verified self person-account link and active workforce record; no employee ID is accepted from the browser.
- [x] Employees can view their own active leave categories and recorded balance ledger totals.
- [x] Employees can submit leave requests with dates, manually specified leave days and a reason.
- [x] Employee requests are written with the verified employee, authority and signed-in actor derived by the database function.
- [x] Employees can view their own request status, authority decision reason and event history.
- [x] Employees can cancel pending requests; cancellation is retained as a decision and event rather than deleting the request.
- [x] Existing authority-admin approval remains in place; approved leave continues to debit the leave ledger transactionally.
- [x] Leave categories requiring cover are excluded from employee self-submission and must be submitted by a supervisor/administrator with a cover arrangement.
- [x] Added employee-select policies for leave categories, balance transactions, requests and request events, plus constrained employee submission/cancellation policies.
- [x] No employee, leave type, balance, request, account link, appointment, membership or community data was seeded or modified.

### S57 limitations and outstanding
- [ ] Employee leave requests requiring cover must be submitted by an administrator; employee nomination and supervisor confirmation of cover is deferred.
- [ ] Supervisor-specific approval routing, delegation and manager separation-of-duties are not implemented; the existing authority-admin approval queue remains the decision point.
- [ ] Employee self-service does not include changing a submitted request; only pending requests may be cancelled and resubmitted.
- [ ] Leave days are entered manually; no statutory entitlement defaults, accrual rules, working-day/public-holiday calculations, carry-over or expiry rules are assumed.
- [ ] Notifications, reminders, escalation, payroll integration, leave calendar and team absence planning remain outstanding.
- [ ] Multi-employment/multi-authority account selection remains unresolved; current self-service follows the latest active linked employment record.
- [ ] Pagination beyond current query limits and authenticated multi-account browser acceptance remain outstanding.
- [ ] GitHub CI confirmation and Vercel deployment verification remain outstanding. No Vercel deployment triggered.

### S57 database changes
- Migration: `supabase/migrations/20270101002300_employee_leave_self_service.sql`.
- Follow-up migration: `supabase/migrations/20270101002400_employee_leave_self_service_lookup.sql` removes the need for employee UPDATE access when resolving the linked employment record.
- Added employee-select policies to leave types, balance transactions, requests and events; constrained request insert, pending cancellation update and event insert policies.
- Added invoker functions `employee_submit_workforce_leave_request` and `employee_cancel_workforce_leave_request`.
- No new tables or seeded records.


---

## S58 — Supervisor leave review and cover management (1 January 2027)

### Implemented
- [x] Team leave approvals workspace at `/community/workforce/approvals`, linked from My employment.
- [x] Supervisor identity is established by a verified self person-account link matching the employee register's existing `reports_to_person_id` relationship.
- [x] Supervisors can view pending leave requests from their direct reports only.
- [x] Supervisors can approve or reject employee-submitted requests with a mandatory reason.
- [x] A supervisor cannot approve or reject a request they personally submitted; authority administrators retain the exception/oversight route.
- [x] Supervisors can submit requests on behalf of direct reports, including cover-required categories.
- [x] Cover employee must be a different active employee in the same authority; overlapping pending or approved cover leave is rejected.
- [x] Approval rechecks available balance, employee date conflicts and cover availability before recording the debit and decision.
- [x] Approval, rejection and supervisor submission events are retained in the existing leave event history.
- [x] Added supervisor-scoped row policies for direct-report employment, leave categories, requests, events and constrained approval balance transactions.
- [x] No employee, reporting-line, leave, cover, account, membership, appointment or community records were seeded or changed.

### S58 limitations and outstanding
- [ ] Acting supervisor appointments and time-limited delegation are not implemented.
- [ ] Multi-level approval chains and authority-configured approval policies remain outstanding.
- [ ] Supervisors can select cover only from their own direct reports; cross-team cover must be arranged by an authority administrator.
- [ ] Supervisor requests submitted on behalf of employees require authority-admin approval; supervisors cannot self-approve.
- [ ] No notifications, reminders, escalations or approval service-level targets.
- [ ] No calendar/team workload visualisation or payroll/attendance integration.
- [ ] Leave days remain manually entered; statutory rules, public holidays, accrual and carry-over are not inferred.
- [ ] Authenticated browser acceptance with real supervisor/direct-report account links remains outstanding.
- [ ] GitHub CI and Vercel production deployment verification remain outstanding. No Vercel deployment triggered.

### S58 database changes
- Migrations: `supabase/migrations/20270101002500_supervisor_leave_review_and_cover.sql`, `supabase/migrations/20270101002600_supervisor_leave_review_read_scope.sql`, `supabase/migrations/20270101002700_supervisor_leave_decision_ledger_order.sql` and `supabase/migrations/20270101002800_supervisor_leave_cover_same_team.sql`.
- Added invoker RPC `supervisor_submit_workforce_leave_request`.
- Extended invoker RPC `decide_workforce_leave_request` to support verified direct supervisors and authority administrators, while preventing submitter self-approval.
- Added direct-supervisor RLS policies for request visibility, submission, decision, event history, employment-register rows, leave categories and tightly constrained approved-leave balance debits.
- Follow-up database corrections ensure the request decision is written before the linked ledger debit in the same transaction, and validate nominated cover staff as another active direct report of the same verified supervisor.
- No new tables or seeded records.


---

## S59 — Workforce leave calendar (1 January 2027)

### Implemented
- [x] Authority-admin leave calendar at `/official/workforce/calendar`, linked from the workforce register and leave management workspace.
- [x] Community employee/supervisor calendar at `/community/workforce/calendar`, linked from My employment and My leave.
- [x] Calendar displays approved leave and pending requests that overlap the selected month; pending requests are visually distinct and explicitly provisional.
- [x] Authority administrators see the authority-scoped workforce calendar; employees see their own leave; verified supervisors also see leave for their recorded direct reports, subject to existing row policies.
- [x] Calendar month navigation, Monday-first month grid, compact mobile layout, monthly entry list and counts for visible, approved and pending entries.
- [x] Displays employee, leave category, date range, status and recorded cover assignment; private request reasons are not shown.
- [x] Calendar dates use the Africa/Johannesburg local calendar; no working-day, public-holiday, statutory entitlement or accrual assumptions are made.
- [x] No new database tables, functions, migrations or seeded records; existing leave records and access policies are reused.
- [x] No employee, leave, account, membership, appointment or community records were seeded or modified.

### S59 limitations and outstanding
- [ ] In-app notifications, email/SMS reminders, configurable notification templates, delivery tracking and escalation.
- [ ] Calendar filters by employee, department/unit, leave category and status.
- [ ] Calendar export (ICS/CSV/PDF) and printable team rosters.
- [ ] Team availability and cover workload indicators beyond the recorded cover name.
- [ ] Cross-team cover planning and delegated/acting supervisor relationships.
- [ ] Working-day and public-holiday calculations, leave-year policy, statutory rules, accrual and carry-over remain unimplemented and must be configured/validated before use.
- [ ] Pagination beyond the calendar's bounded query limits and multi-employment account switching.
- [ ] Authenticated browser acceptance with employee, supervisor and authority-admin accounts; current connected database has no workforce employment records.
- [ ] Production deployment verification.

### S59 verification record
- Branch: `main`.
- No database migration required; this milestone reads existing workforce and leave records.
- The S58 CI run `53159574615` exposed a nullable TypeScript access in the supervisor decision action after ESLint passed. The null narrowing has been corrected in this commit; a new CI run is required to verify the full build.
- No Supabase data was inserted, updated or deleted.
- No Vercel deployment triggered.


---

## S60 — Workforce leave notifications and supervisor reminders (1 January 2027)

### Implemented
- [x] Reuses the existing community notification centre at `/community/notifications`; no competing notification centre introduced.
- [x] New workforce leave notification records are generated automatically when a leave request is submitted, approved, rejected or cancelled.
- [x] Employee receives an in-app submission notice and a decision/cancellation notice.
- [x] The employee's recorded direct supervisor receives an in-app review task notice when a request is submitted; supervisor receives a cancellation notice if the employee cancels.
- [x] A daily scheduled database job creates an in-app supervisor reminder when a leave request has remained pending for at least 48 hours; repeat reminders are limited to one per request per 72 hours while it remains pending.
- [x] Community notification centre shows workforce leave updates with read/unread state and links to My leave or Team approvals.
- [x] Read acknowledgements are limited to the notification recipient's verified self person-account link.
- [x] Notifications contain employee name, leave category and date range only; private request reasons are not copied into notifications.
- [x] Existing leave approval and request workflows remain authoritative; notifications do not approve, reject or alter leave requests.
- [x] No email/SMS provider integration or delivery claims. Current delivery is in-app only.
- [x] No employee, leave request, account, membership, appointment or community records were seeded or changed.

### S60 limitations and outstanding
- [ ] Email and SMS delivery, provider configuration, consent/preferences, delivery receipts, retries and failure handling.
- [ ] Authority-configurable notification templates, event subscriptions and quiet hours.
- [ ] Reminder escalation to authority administrators when a supervisor does not act; authority-admin person-account mapping may be absent.
- [ ] Acting supervisor/delegated approver notification routing.
- [ ] User notification preferences and digest controls.
- [ ] Authenticated browser acceptance with employee and supervisor accounts; current connected database has zero workforce employees and leave requests.
- [ ] Production deployment verification.

### S60 verification record
- Branch: `main`.
- Database migration: `supabase/migrations/20270101154606_workforce_leave_notifications_and_reminders.sql`.
- Added recipient-scoped in-app notification storage, event trigger, recipient read policies and a daily `pg_cron` reminder job at 07:15 Africa/Johannesburg.
- Supabase `pg_cron` is already installed and used by the existing appeal reminder scheduler; the new job is separate and does not modify the existing job.
- Database verification confirmed the trigger and both database functions exist, the reminder job is active, and workforce employee/request/notification/event counts remain zero.
- No existing authority, Bafokeng/demo, community, account, appointment or workforce records were changed.
- No Vercel deployment triggered.


---

## S61 — Notification preferences and authority configuration (1 January 2027)

### Implemented
- [x] Extends the existing /community/notifications centre; no duplicate notification centre created.
- [x] Added authority-admin configuration at /official/workforce/notifications, linked from Leave management.
- [x] Authorities can independently enable or disable six workforce leave notification events: employee submission, supervisor review, approval, rejection, cancellation and pending-request reminder.
- [x] Authorities can customise each event's title and message templates. Supported placeholders: {employee_name}, {leave_name}, {start_date} and {end_date}.
- [x] Existing/default event wording remains active when an authority has not saved a rule. Saving a rule changes future notifications only; existing notification history is retained.
- [x] Added community self-service preferences at /community/notifications/preferences for each active linked employee identity. Individuals can enable or disable each of the six in-app workforce leave event types.
- [x] Authority event rules and individual preferences are applied by the database trigger before new notifications are inserted. Daily supervisor reminders also respect both the authority rule and the supervisor's personal preference.
- [x] Authority rules are authority-scoped; individual preferences are limited to the user's verified self person-account link. No preferences are created for other people.
- [x] Existing notifications, leave decisions, leave balances, reminder schedule and recipient read-state workflow remain intact.
- [x] No email/SMS provider, external delivery, quiet hours, digest, delivery receipt or escalation service is claimed or configured.
- [x] No authority, Bafokeng/demo, employee, leave request, account, membership, appointment or community records were seeded or changed.

### S61 database changes
- Migration: supabase/migrations/20270101155158_workforce_leave_notification_preferences_and_authority_rules.sql.
- Added makgotla.workforce_leave_notification_rules for authority-level event switches and message templates.
- Added makgotla.workforce_leave_notification_preferences for per-person, per-authority, per-event in-app preferences.
- Both tables have RLS enabled, authenticated grants limited to required operations, and row policies scoped to the authority administrator or the verified notification recipient respectively.
- Updated private.notify_workforce_leave_request() to apply authority rules, templates and recipient preferences to new leave events.
- Updated private.dispatch_workforce_leave_reminders() to apply the configured reminder event and recipient preference while retaining the 48-hour initial delay and 72-hour repeat throttle.
- Existing cron job makgotla-workforce-leave-reminders remains scheduled at 07:15 Africa/Johannesburg. No schedule change was made.

### S61 limitations and outstanding
- [ ] Authority event configuration currently covers workforce leave notifications only; succession, document, announcement and other notification types are not yet configurable through this workspace.
- [ ] Current official access check still uses the existing authority_admin role code. Full authority-created roles, permission assignment and scope remain outstanding under the original configurable RBAC requirement.
- [ ] User preferences currently cover in-app leave notifications only; channel preferences, quiet hours, digest schedules and per-device settings are not implemented.
- [ ] Supervisor cancellation notices currently use the standard wording rather than a separately configurable supervisor-specific cancellation template.
- [ ] Email/SMS provider integration, consent management, delivery receipts, retries, failure queues and escalation remain outstanding.
- [ ] Acting supervisor and delegated approver notification routing remains outstanding.
- [ ] Authenticated browser acceptance with employee, supervisor and authority-admin accounts remains outstanding; connected database has zero workforce employees and leave requests.
- [ ] GitHub CI and Vercel deployment verification are required for this commit. No Vercel deployment is triggered by this milestone.

### S61 verification record
- S60 CI run 53161259879 completed successfully, including dependency installation, ESLint, TypeScript and production build.
- Supabase migration 20270101155158 applied successfully.
- Supabase verification confirmed both new tables, all six row policies, both updated private functions and the active existing reminder cron job.
- New rule/preference rows, workforce notification rows, employee records and leave requests all remain at zero.
- No Vercel deployment triggered.


---

## S62 — Unified Community Notification Inbox (1 January 2027)

### Implemented
- [x] Reworked the existing /community/notifications page into one chronological notification feed rather than separate module-specific sections.
- [x] Combines four existing sources without copying or moving their records: succession/family notifications, workforce leave notifications, governance document notifications and community announcement deliveries.
- [x] Each feed item displays its source category, title, message, read/unread state, authority/source label and South African local date/time.
- [x] Added source filtering, read/unread filtering and text search across notification title, message and authority label.
- [x] Unread and total counts are calculated from the combined feed, before applying filters.
- [x] Each item links to its existing module destination. Read acknowledgements call the existing source-specific workflow, so the original module record remains the source of truth.
- [x] Announcement read acknowledgement now returns to the unified inbox and reports success/errors consistently.
- [x] Existing workforce notification preferences remain accessible from the inbox.
- [x] Existing records are queried directly; no notification duplication, migration, backfill or seed data was introduced.
- [x] No database schema or existing authority/community/workforce/demo records were changed.

### S62 data and loading behaviour
- Succession, workforce and announcement feeds are each limited to the latest 100 available records per source; document notifications are returned by the existing current-user database function.
- Feed chronology is assembled in the server-rendered page using the source event timestamp. Announcement deliveries use their announcement's published timestamp because the delivery table does not store a separate creation timestamp.
- If one source fails to load, the page still displays available sources and shows a visible incomplete-feed warning.
- Notification preferences remain workforce-leave-specific from S61. This milestone unifies presentation and read acknowledgement, not yet all module-level event configuration.

### S62 limitations and outstanding
- [ ] Governance meeting invitations, meeting changes, resolution assignments/progress, application/case updates, land/PTO and other service workflows do not yet all emit records into this unified feed.
- [ ] Authority-wide event subscriptions and templates for all modules remain outstanding; the existing authority configuration currently covers workforce leave events.
- [ ] Pagination or incremental loading beyond the latest 100 records per source is not implemented.
- [ ] Bulk mark-as-read, archive, snooze and notification retention controls are not implemented.
- [ ] Email/SMS delivery, quiet hours, digests and delivery receipts remain outstanding.
- [ ] Full browser acceptance with populated test notifications across all four sources remains outstanding; connected announcement delivery table currently has zero rows.
- [ ] GitHub CI for this commit must complete. No Vercel production deployment is triggered by this milestone.

### S62 verification record
- S61 GitHub Actions run 53161883911 completed successfully: dependency installation, ESLint, TypeScript and production build.
- Database metadata was checked for the four source tables and existing document/announcement read RPCs. Announcement delivery rows currently total zero.
- No database migration was required for S62.


---

## S63 — Governance workflow notifications (1 January 2027)

### Implemented
- [x] Extended the existing community notification inbox with governance workflow updates; no separate notification centre was created.
- [x] Verified community people receive in-app notifications when invited to governance meetings.
- [x] Meeting invitees are notified when meeting status, scheduled time or venue changes, including cancellations.
- [x] Verified active governance body members receive notifications when a resolution action is assigned to their membership.
- [x] Assigned members receive progress/status notifications when action status, percentage or progress note changes.
- [x] Notifications display source, title, message, authority and South African local timestamp; read acknowledgement is limited to the recipient's verified self account link.
- [x] Events are generated transactionally by database triggers. Existing meeting and resolution records remain authoritative.
- [x] No existing authority, Bafokeng/demo, meeting, resolution, membership, account or community records were seeded or modified.

### S63 database changes
- Migration: supabase/migrations/20270101160000_governance_workflow_notifications.sql.
- Added makgotla.governance_workflow_notifications with recipient-scoped row policies and an indexed recipient timeline.
- Added triggers for meeting invitations, meeting status/date/venue changes, resolution action assignment and resolution action progress changes.
- In-app delivery only; no external email/SMS provider is configured.

### S63 limitations and outstanding
- [ ] Meeting invitation response notifications to organisers are not implemented.
- [ ] Assignments to an entire governance body without a named member do not fan out to all members.
- [ ] Resolution action updates currently notify the assigned member only; watchers, creators and oversight subscriptions are not implemented.
- [ ] Document review/approval routing continues to use the existing document notification workflow and is not expanded in S63.
- [ ] Meeting/resolution event preferences and templates are not yet configurable.
- [ ] Pagination beyond the latest 100 governance workflow notifications, bulk acknowledgement, archive, quiet hours, digest and email/SMS delivery remain outstanding.
- [ ] Authenticated browser acceptance with populated meeting and resolution fixtures remains outstanding; no test data was inserted.
- [ ] GitHub CI and Vercel deployment verification are required. No Vercel deployment triggered.

### S63 verification record
- Supabase migration applied successfully.
- No existing records were inserted, updated or deleted by the migration.
- S62 GitHub Actions run 53162244275 completed successfully, including ESLint, TypeScript and production build.
- No Vercel deployment triggered.


---

## S64 — Governance notification preferences and authority controls (1 January 2027)

### Implemented
- [x] Added authority-admin governance notification settings at `/official/governance/notifications`, linked from the Meetings register.
- [x] Authorities can independently enable or disable six governance workflow event types: meeting invitation, meeting status change, cancellation, rescheduling/time-or-venue change, resolution action assignment and resolution action progress.
- [x] Added governance event preferences to `/community/notifications/preferences` for every verified person-account identity, not only people with workforce employee records.
- [x] Individuals can independently enable or disable each of the six governance in-app event types for each verified authority/person identity.
- [x] A database before-insert trigger applies both authority-level and recipient-level preferences to new governance workflow notifications. Missing settings default to enabled to preserve existing behaviour.
- [x] Existing notification records and read states are retained. Preferences affect future notifications only.
- [x] Authority configuration and personal preferences are authority/person scoped with RLS and authenticated grants; no other person's preference can be changed through the community UI.
- [x] Workforce leave notification settings and delivery behaviour are unchanged.
- [x] No existing authority, Bafokeng/demo, person, meeting, resolution, membership, account or notification records were seeded or modified.

### S64 database changes
- Migration: `supabase/migrations/20270101161000_governance_workflow_notification_preferences.sql`.
- Added `makgotla.governance_workflow_notification_rules` for authority event switches.
- Added `makgotla.governance_workflow_notification_preferences` for verified person's event preferences.
- Added a database trigger gate on `makgotla.governance_workflow_notifications` to suppress future events when either the authority or recipient has disabled that event.
- Both tables have RLS enabled, explicit authenticated grants and row policies scoped to authority administrators or verified person-account owners.

### S64 limitations and outstanding
- [ ] Governance notification title/message templates are not yet configurable; this milestone adds event switches only.
- [ ] Event preference controls cover the six S63 meeting/resolution event types. Succession, document, announcement, case and service notifications are not yet included in this governance settings page.
- [ ] Quiet hours, digest scheduling, channel selection, email/SMS delivery, provider consent, delivery receipts, retry handling and failure queues remain outstanding.
- [ ] Bulk mark-as-read, archive, snooze and notification retention controls remain outstanding.
- [ ] Meeting invitation response notifications to organisers, whole-body resolution assignment fan-out, watchers and oversight subscriptions remain outstanding.
- [ ] Authenticated browser acceptance with populated meeting and resolution fixtures remains outstanding; no test data was inserted.
- [ ] GitHub CI and Vercel deployment verification are required. No Vercel deployment triggered.

### S64 verification record
- S63 GitHub Actions run 53162978628 completed successfully, including dependency installation, ESLint, TypeScript and production build.
- Supabase migration applied successfully.
- Existing governance workflow notification rows remain unchanged; no notification or preference fixtures were inserted.
- No Vercel deployment triggered.


---

## S65 — Meeting RSVP response notifications (1 January 2027)

### Implemented
- [x] Meeting organisers receive an in-app governance notification when an invitee changes their RSVP response to accepted, declined or tentative.
- [x] Response notifications are generated transactionally by a database trigger on the existing `makgotla.meeting_invitations` table; the invitation remains the authoritative RSVP record.
- [x] The organiser recipient is resolved from the meeting's `created_by` account to a verified self person-account link within the same authority. The invitee is excluded from receiving their own organiser notification.
- [x] The notification identifies the invitee, meeting title and response; it links from the existing community inbox to the official meeting RSVP register.
- [x] The authority-admin governance notification settings and community personal notification preferences now include the `rsvp_response` event type.
- [x] The official RSVP register displays the response state and South African local response timestamp, or indicates that a response is still pending.
- [x] The existing response RPC remains the entry point for community RSVP changes; no new parallel RSVP workflow was created.
- [x] No notification backfill, test fixture, invitation, meeting, person, membership, account or authority data was inserted or modified.

### S65 database changes
- Migration: `supabase/migrations/20270101162000_meeting_rsvp_response_notifications.sql`.
- Extended the event-type check constraints on `governance_workflow_notification_rules` and `governance_workflow_notification_preferences` to include `rsvp_response`.
- Added `private.notify_meeting_rsvp_response()` and trigger `governance_meeting_rsvp_response_notification`.
- The existing governance notification preference trigger continues to apply authority and individual opt-outs to RSVP notifications.
- No new tables or public notification endpoints were added.

### S65 limitations and outstanding
- [ ] Organiser notification requires the meeting creator's account to have a verified self person-account link in the same authority. If no such link exists, the RSVP remains recorded but no organiser notification is generated.
- [ ] If a meeting is created by a shared/service account or an account without a verified person link, fallback routing to authority administrators is not implemented.
- [ ] Invitation recipients cannot currently add a response note or reason; only accepted, declined and tentative states are supported.
- [ ] Notification templates, escalation when invitees do not respond, RSVP deadlines and automatic reminders remain outstanding.
- [ ] RSVP response changes are notified to the organiser; additional watchers, minute secretaries and delegated organisers are not included.
- [ ] Authenticated browser acceptance with a meeting creator and invitee test accounts remains outstanding; no test records were inserted.
- [ ] GitHub CI and Vercel deployment verification are required. No Vercel deployment triggered.

### S65 verification record
- S64 GitHub Actions run 53163613399 completed successfully: dependency installation, ESLint, TypeScript and production build.
- Supabase migration applied successfully.
- Existing meeting invitations, governance workflow notifications, preferences and authority rules were not backfilled or modified.
- No Vercel deployment triggered.


---

## S66 — Meeting RSVP management and automated reminders (1 January 2027)

### Implemented
- [x] Added an optional RSVP response deadline to each scheduled governance meeting.
- [x] Authority administrators can configure, change or clear a meeting response deadline from the existing Meeting Invitations and RSVPs workspace.
- [x] A deadline must be in the future and earlier than the meeting start. Enabling reminders requires a deadline.
- [x] Added an authority-admin RSVP summary for each meeting: invitations sent, accepted, declined, tentative and pending responses, with deadline status and response rate.
- [x] Invitee details can be expanded to view the response state and timestamp, or the original invitation date when still pending.
- [x] Added optional automated in-app reminders for pending invitees with verified person-account links in the same authority.
- [x] Reminders begin during the 72-hour window before the deadline and repeat no more than once per 24 hours. No reminders are sent after the deadline, after a meeting is no longer scheduled, or when the invitee has responded.
- [x] Reminder notifications use the existing governance notification inbox and existing authority/person preference controls. Added the `rsvp_reminder` event to both preference settings.
- [x] Added a daily Supabase Cron job at 07:30 South African time. Existing appeal and workforce leave schedules are unchanged.
- [x] Existing meeting and invitation rows remain authoritative. No meeting, invitation, notification, person, membership, account or authority records were inserted, updated or deleted by this migration.

### S66 database changes
- Migration: `supabase/migrations/20270101163000_meeting_rsvp_deadlines_and_reminders.sql`.
- Added `rsvp_deadline_at` and `rsvp_reminders_enabled` to `makgotla.governance_meetings`, with deadline-before-meeting and reminders-require-deadline constraints.
- Added indexes for scheduled meeting deadlines and recent RSVP reminder lookup.
- Extended governance notification event constraints with `rsvp_reminder`.
- Added `private.dispatch_meeting_rsvp_reminders()`, which creates preference-gated in-app notifications for eligible pending invitations.
- Added Cron job `makgotla-meeting-rsvp-reminders` at `30 5 * * *` (UTC), corresponding to 07:30 SAST.

### S66 limitations and outstanding
- [ ] Reminder timing is daily and fixed to the 72-hour window; per-meeting custom lead times, reminder frequency and maximum reminder counts are not configurable.
- [ ] Reminders are in-app only. Email/SMS delivery, delivery receipts, retries and escalation remain outstanding.
- [ ] Deadline changes do not issue a separate notice to invitees; organisers can communicate changes through existing meeting communications.
- [ ] Meetings with no deadline retain the previous RSVP behaviour and receive no automated reminders.
- [ ] The RSVP summary is limited to the latest 200 meetings and latest 1,000 invitations loaded by the page; pagination/export is outstanding.
- [ ] Authenticated browser acceptance with populated meeting and invitation fixtures remains outstanding; no test data was inserted.
- [ ] GitHub CI and Vercel deployment verification are required. No Vercel deployment triggered.

### S66 verification record
- S65 GitHub Actions run 53164068624 completed successfully: dependency installation, ESLint, TypeScript and production build.
- Before migration, the meeting, invitation, governance notification, authority rule and personal preference tables each contained zero rows in the connected project.
- Supabase migration applied successfully. Existing meeting and invitation records were not modified.
- Cron extension is present; existing appeal and workforce leave jobs were retained.
- No Vercel deployment triggered.

---

## S67 — Delegated meeting organisers and RSVP exception management (1 January 2027)

### Implemented
- [x] Authority administrators can assign additional RSVP organisers to an individual meeting from the existing Meeting Invitations and RSVPs workspace.
- [x] Delegates are selected only from active people in the same authority who have a verified self person-account link.
- [x] Authority administrators can remove a delegated RSVP organiser. Removing a delegate affects future response notifications; it does not delete historic notifications or follow-up records.
- [x] When an invitee changes an RSVP to accepted, declined or tentative, the existing notification trigger now notifies the meeting creator and all assigned delegates with verified self account links in the same authority.
- [x] Duplicate recipients are collapsed and the responding invitee is excluded. Existing authority-level and personal notification preferences continue to apply.
- [x] Added an RSVP follow-up workspace for unanswered invitations. Administrators can record manual reminders, phone calls, emails, in-person contact or other follow-up, with a required note and timestamp.
- [x] Follow-up records are visible against the relevant pending invitation and remain as an administrative history. Follow-up records cannot be edited or deleted through the application.
- [x] The follow-up form only accepts invitations that are still pending at the time the record is submitted. It does not change the RSVP response or attendance record.
- [x] The existing meeting, invitation and notification records remain authoritative. No meeting, invitation, person, account, membership, authority or notification records were seeded or modified.

### S67 database changes
- Migration: `supabase/migrations/20270101170000_meeting_rsvp_delegates_and_followups.sql`.
- Added `makgotla.governance_meeting_rsvp_organisers` for meeting-specific delegate assignments.
- Added `makgotla.meeting_rsvp_followups` for append-only RSVP follow-up history.
- Both tables have RLS enabled, explicit authenticated grants and authority-admin row policies. Delegate assignment additionally requires an active person and a verified self account link in the same authority.
- Updated `private.notify_meeting_rsvp_response()` to include the meeting creator and designated delegates while retaining recipient preference filtering.
- No new notification event type or public notification endpoint was introduced.

### S67 limitations and outstanding
- [ ] Delegates receive RSVP response notifications only. They do not receive meeting-change notifications and are not granted access to the official administration workspace.
- [ ] Delegate assignments are managed by authority administrators only; configurable delegation permissions and delegated role scopes remain outstanding.
- [ ] Follow-up is a manual record only. The application does not send an email, SMS, WhatsApp message or external invitation from this workflow.
- [ ] Follow-up records do not yet support attachments, due dates, escalation, assignment to another staff member or outcome categories beyond the recorded note/type.
- [ ] The workspace still loads at most 200 meetings and 1,000 invitations/follow-up records; pagination, export and long-term retention controls remain outstanding.
- [ ] RSVP response notes from invitees, automated escalation for overdue responses and configurable reminder schedules remain outstanding.
- [ ] Authenticated browser acceptance with populated meeting, invitation and verified delegate fixtures remains outstanding. No test data was inserted.
- [ ] GitHub CI for this commit must complete. No Vercel production deployment is triggered by this milestone.

### S67 verification record
- Supabase migration applied successfully.
- Both new tables were confirmed present with RLS enabled and the expected authority-admin read/insert/delete policies. Follow-up history has read/insert policies only.
- Both new tables contain zero rows. No existing authority, Bafokeng/demo, meeting, invitation, person, account, membership, notification or follow-up data was changed.
- The previous S66 GitHub Actions run 53164957598 completed successfully. S67 CI is pending after the repository commit.
- No Vercel deployment triggered.

---

## S68 — Structured meeting agenda and item outcomes (1 January 2027)

### Implemented
- [x] Added a dedicated authority-admin Meeting Agenda workspace at `/official/meetings/agenda`, linked from the existing meetings register.
- [x] Administrators can select an existing meeting and add ordered agenda items while that meeting remains scheduled.
- [x] Each item records its title, type (opening, administrative, approval, discussion, presentation, report or other), optional presenter/responsible person and optional allocated time.
- [x] Agenda item numbers are assigned in insertion order per meeting. Each meeting has a maximum of 500 structured items.
- [x] When the meeting status is held, administrators can record each item's outcome as discussed, deferred or noted.
- [x] Outcome records support a discussion summary and a separate decision/agreed-action field. Discussed items require a discussion or decision entry; deferred items require a reason/summary.
- [x] Agenda outcomes are distinct from formal resolutions. Existing Minutes and Resolutions workflows remain the authoritative process for versioned minutes and formal resolution decisions.
- [x] Existing free-text `governance_meetings.agenda` data remains untouched and is still displayed in the meeting register. Structured agenda items are additive.
- [x] No existing meeting, agenda, minutes, resolution, invitation, person, account, membership, authority or Bafokeng/demo records were inserted, updated or deleted.

### S68 database changes
- Migrations: `supabase/migrations/20270101173000_governance_meeting_agenda_items.sql` and `supabase/migrations/20270101173500_meeting_agenda_authority_scope_fix.sql`.
- Added `makgotla.governance_meeting_agenda_items` with authority and meeting references, item numbering, type, presenter, allocated minutes, outcome status, discussion summary and decision/action text.
- Added per-meeting item-number uniqueness and an authority/meeting/order index.
- RLS is enabled with authority-admin select, insert and update policies. New items can only be inserted for scheduled meetings; outcome updates require a held meeting and the authenticated editor ID. A follow-up migration explicitly qualifies the meeting/agenda authority comparison in insert and update policies.
- Explicit authenticated grants are limited to select, insert and update. No delete policy or delete grant is provided; agenda history is retained.
- No new notification event, public endpoint or storage bucket was introduced.

### S68 limitations and outstanding
- [ ] Agenda items are currently inserted in order; drag-and-drop reordering, renumbering and agenda templates remain outstanding.
- [ ] Items cannot yet be deleted or formally withdrawn. Corrections should be recorded in the meeting outcome until a governed amendment history is added.
- [ ] Presenter is a free-text name, not a linked person or governance-body membership.
- [ ] Supporting papers, document attachments, item-specific access restrictions and public/community agenda publication remain outstanding.
- [ ] Formal resolutions are not linked to individual agenda items in this milestone.
- [ ] The workspace loads at most 200 meetings and 500 agenda items for the selected meeting; pagination and export remain outstanding.
- [ ] Authenticated browser acceptance with populated meeting fixtures remains outstanding. No test data was inserted.
- [ ] GitHub CI must complete and production deployment must be separately verified. No Vercel deployment triggered.

### S68 verification record
- Both Supabase migrations applied successfully.
- The new agenda table was confirmed present with RLS enabled, zero rows, and authority-admin select/insert/update policies. The insert/update policies were re-queried after the scope correction to confirm the meeting authority is explicitly matched to the agenda item's authority.
- The new agenda table contains zero rows after migration. Existing meeting and governance records were not modified.
- S67 GitHub Actions run 53166176272 completed successfully, including ESLint, TypeScript and production build.
- S68 CI is pending after the repository commit. No Vercel deployment triggered.

 
---

## S69 — Meeting pack and version-pinned supporting documents (1 January 2027)

### Implemented
- [x] Added an authority-admin Meeting Pack workspace at `/official/meetings/pack`, linked from the meetings register and structured agenda.
- [x] Administrators can select a scheduled or held meeting and attach an existing governance document as a general paper or to a specific structured agenda item.
- [x] Only the current approved or published version of a document in the same authority is eligible. Draft, submitted, rejected and archived records are excluded.
- [x] Each attachment stores an immutable reference to the exact document and version, including title, category, filename, MIME type, file size and private storage path. Document content is not duplicated.
- [x] Existing pack entries retain their selected version if a governance document later receives a replacement version. New versions must pass the existing review/publication workflow before attachment.
- [x] Administrators can open a short-lived signed link to the private file. The existing `makgotla-governance-records` bucket is reused; no new bucket or public file URL is introduced.
- [x] Pack entries are append-only in this milestone. Authenticated update/delete privileges are not granted.
- [x] No existing document, version, meeting, agenda item, resolution, invitation, person, account, membership, authority or Bafokeng/demo record was inserted, updated or deleted.

### S69 database changes
- Migrations: `supabase/migrations/20270101180000_meeting_pack_document_snapshots.sql` and `supabase/migrations/20270101180500_meeting_pack_policy_scope_correction.sql`.
- Added `makgotla.governance_meeting_pack_documents` with authority, meeting, optional agenda-item, document and exact-version references plus immutable metadata snapshots.
- Composite foreign keys ensure the agenda item belongs to the same authority and meeting and that the selected document version exists.
- Added authority/meeting retrieval index and uniqueness constraint to prevent attaching the same version twice to the same meeting/agenda item.
- RLS is enabled with authority-admin select and insert policies. A follow-up policy correction explicitly qualifies every outer pack-row reference in the insert predicate, including authority, meeting, document and version IDs. Inserts require the authenticated attaching user, a scheduled/held meeting in the same authority and a matching current approved/published document version.
- Authenticated grants are limited to select and insert. No update/delete grant or policy is provided.
- Existing private governance-record storage is reused. No document copy, notification or public endpoint was created.

### S69 limitations and outstanding
- [ ] Pack contents are currently a live list of immutable attachment references, not a formally issued/frozen pack with its own publication number, generated PDF, signed manifest or dispatch history.
- [ ] Pack access is limited to authority administrators. Controlled access for meeting invitees, officials and other authorised participants remains outstanding.
- [ ] The workspace does not send papers by email, SMS or WhatsApp and does not notify invitees when pack contents change.
- [ ] Pack cover sheets, combined PDF, print layouts, export and document ordering/reordering remain outstanding.
- [ ] Per-paper access/download audit, read receipts and acknowledgements remain outstanding.
- [ ] Attachment withdrawal/removal is not available; a governed amendment history is required first.
- [ ] The workspace loads at most 200 meetings, 500 agenda items and 500 eligible documents; pagination and large-pack handling remain outstanding.
- [ ] Authenticated browser acceptance with populated meeting/document fixtures remains outstanding. No test data was inserted.
- [ ] GitHub CI and Vercel production deployment verification are required. No Vercel deployment triggered.

### S69 verification record
- Supabase migration applied successfully.
- The new table has RLS enabled, authority-admin select/insert policies, explicit authenticated select/insert grants and no update/delete grant.
- The existing governance document register currently contains no records in the connected project, so no live pack attachments were created or changed.
- S68 GitHub Actions run 53166710451 completed successfully, including ESLint, TypeScript and production build.
- S69 GitHub CI is pending after the repository commit. No Vercel deployment triggered.

 
---

## S70 — Meeting pack publication and controlled invitee distribution (1 January 2027)

### Implemented
- [x] Authority administrators can publish a prepared meeting pack from `/official/meetings/pack`.
- [x] Publishing creates a numbered, immutable edition. Re-publishing creates a new edition and leaves earlier editions unchanged.
- [x] Each edition snapshots meeting title/number, start/end time, venue, free-text agenda, structured agenda items and outcomes, and the exact attached document versions.
- [x] The publication operation is transactional. It requires an authority-admin session, a scheduled or held meeting and at least one attached paper.
- [x] The publication recipient list is snapshotted from meeting invitations at publication time, including each invitee's RSVP state at that point. Invitations added later are not silently added to an earlier edition.
- [x] Verified invitees can open published editions from their existing Community Portal meeting calendar at `/community/calendar`.
- [x] A dedicated community pack page displays the published meeting details, agenda and supporting papers. Private paper links expire after 10 minutes and use the existing governance-records bucket.
- [x] Invitee visibility requires a matching publication recipient and a currently verified self person-account link. Authority administrators retain their existing administrative access.
- [x] No email, SMS, WhatsApp or external message is sent. Distribution is in-app only.
- [x] No existing meeting, invitation, document, document version, agenda item, person, account, membership, authority or Bafokeng/demo record was inserted, updated or deleted.

### S70 database changes
- Migration: `supabase/migrations/20270101182000_meeting_pack_publication_and_invitee_distribution.sql`.
- Added `makgotla.governance_meeting_pack_publications`, `makgotla.governance_meeting_pack_publication_documents` and `makgotla.governance_meeting_pack_publication_recipients`.
- Publication rows preserve meeting and agenda snapshots. Publication-document rows preserve exact document/version metadata and private storage paths. Recipient rows preserve the invitee and RSVP state at publication time.
- Added `makgotla.publish_meeting_pack(uuid)`, an atomic publication function with authority-admin, meeting-state and non-empty-pack checks.
- All three tables have RLS enabled, explicit authenticated grants, admin read/insert policies and invitee read policies. No authenticated update/delete grants are provided.
- Added a Storage read policy for published pack documents that permits only a verified person included in the edition's recipient snapshot. The existing private bucket is reused.
- No new storage bucket or duplicate file content was created.

### S70 limitations and outstanding
- [ ] Distribution is in-app only. Email/SMS/WhatsApp delivery, delivery retries and external delivery receipts remain outstanding.
- [ ] An invitee added after publication is not automatically added to an existing edition. The administrator must publish a new edition to include the updated invitation list.
- [ ] There is no combined PDF, cover sheet, print-ready export, digital signature or signed manifest.
- [x] Pack opens, receipt acknowledgements and required-paper acknowledgements are implemented in S71; file-level view/download audit remains outstanding.
- [ ] Publication withdrawal, correction notes and superseded-edition banners remain outstanding. Previous editions are retained as historical snapshots.
- [ ] Invitee access is based on a verified self person-account link. Proxy/guardian access and delegated representation are not included.
- [ ] No browser acceptance with populated meeting/document/invitation fixtures was performed. No test data was inserted.
- [ ] GitHub CI and Vercel deployment verification are required. No Vercel deployment triggered.

### S70 verification record
- Supabase migration applied successfully.
- Existing document register and meeting-pack attachment register were empty at the last check; no publication or recipient rows were seeded.
- S69 CI run 53169430912 completed successfully, including ESLint, TypeScript and production build.
- S70 GitHub CI run 53170780350 completed successfully (ESLint, TypeScript and production build). No Vercel deployment triggered.

 
## S71 — Meeting pack acknowledgements and read receipts (1 January 2027)

### Implemented
- [x] Published pack page visits create append-only `pack_opened` events for the verified invitee. A page open is not treated as acknowledgement.
- [x] Invitees can explicitly acknowledge receipt of a published edition. The action is recorded once per invitee and edition.
- [x] Authority administrators can mark individual attached papers as requiring acknowledgement before publication. This requirement is copied into the immutable publication snapshot.
- [x] Invitees can explicitly acknowledge each paper marked as required in that edition. Each required paper can be acknowledged once by each invitee.
- [x] The authority-admin Meeting Pack workspace includes an edition-level register showing invitee pack opens, receipt acknowledgement status and required-paper acknowledgement totals.
- [x] Event history is append-only. Authenticated users cannot update or delete acknowledgement events.
- [x] Only a verified invitee linked to the publication recipient snapshot can record their own events. Authority administrators can read the register for their authority.
- [x] No email, SMS or WhatsApp delivery was added. No test or demo data was inserted.

### S71 database changes
- Migration: `supabase/migrations/20270101190000_meeting_pack_acknowledgements.sql`.
- Added `acknowledgement_required` to draft pack attachments and publication-document snapshots. The publication function copies the requirement into each immutable edition.
- Added `makgotla.governance_meeting_pack_acknowledgement_events` for pack opens, receipt acknowledgements and required-paper acknowledgements.
- Unique indexes prevent duplicate receipt and document acknowledgements for the same invitee and edition. Pack opens remain a separate repeatable event.
- RLS permits verified invitees to insert their own events and read their own history; authority administrators can read their authority's event register. No authenticated update/delete privileges are granted.

### S71 limitations and outstanding
- [ ] Pack opens are recorded when the published pack page is rendered; this is not proof that every paper was opened or read.
- [ ] File-level view/download events, time spent reading, device/session metadata and delivery receipts remain outstanding.
- [ ] Acknowledgements cannot currently be withdrawn, corrected or annotated by an administrator; correction governance remains outstanding.
- [ ] Guardian/proxy acknowledgement and delegated recipient workflows remain outstanding.
- [ ] The admin register currently identifies invitees by a shortened person reference rather than a resolved display name.
- [ ] Browser acceptance with populated meeting/invitee/document fixtures remains outstanding. No fixtures were inserted.
- [ ] External notifications and delivery remain outstanding.

### S71 verification record
- S70 CI run 53170780350 completed successfully before S71 changes.
- S71 migration was applied and its new columns, RLS policies and empty event table were verified. GitHub Actions run 53171912199 completed successfully (ESLint, TypeScript and production build). No Vercel deployment was included.
- No Vercel deployment is included in this milestone.


## S72 — Meeting pack publication change management (1 January 2027)

### Implemented
- [x] Authority administrators can add a dated correction note to a published edition without altering its immutable meeting, agenda or document snapshots.
- [x] Authority administrators can withdraw an edition with an explanatory note. Withdrawn editions are removed from the Community Portal calendar and their pack page displays a withdrawal notice instead of papers.
- [x] Publishing a new edition automatically records the prior active edition as superseded and links it to the replacement edition. Historical publication rows and acknowledgement events are retained.
- [x] The community pack page labels superseded editions as historical and links directly to the replacement edition. The calendar labels superseded editions and omits withdrawn editions.
- [x] Publication lifecycle events are append-only, authority-scoped and timestamped. No authenticated update/delete privilege is granted.
- [x] No existing publication or meeting was withdrawn, superseded or changed. No notification or test records were inserted.

### S72 database changes
- Migration: `supabase/migrations/20270101193000_meeting_pack_publication_change_management.sql`.
- Added `makgotla.governance_meeting_pack_publication_events` with correction-note, superseded and withdrawn event types.
- Added `makgotla.record_meeting_pack_publication_change(uuid,text,text,uuid)`, an authority-admin-only invoker function for correction notes and withdrawals.
- Updated `makgotla.publish_meeting_pack(uuid)` to mark earlier active editions superseded in the same publication transaction.
- RLS permits authority administrators and verified publication invitees to read lifecycle events; only authority administrators can insert through the invoker RPC. Events cannot be updated or deleted by authenticated users.

### S72 limitations and outstanding
- [ ] No email, SMS, WhatsApp or new in-app notification is sent when an edition is published, corrected, superseded or withdrawn. Notification delivery and preferences remain a separate milestone.
- [ ] Withdrawal reasons are administrator-entered, but a separate confirmation step is not yet implemented.
- [ ] A correction note does not modify an edition; material corrections should be made in a newly published edition so the previous copy remains historical.
- [ ] No browser acceptance with populated meeting/invitee/document fixtures was performed. No test data was inserted.
- [ ] No Vercel deployment was performed.

### S72 verification record
- S71 GitHub Actions run 53171912199 completed successfully (ESLint, TypeScript and production build).
- S72 database migration was applied successfully. Post-migration verification and S72 CI status are recorded after commit.
- No existing meeting, invitation, publication, acknowledgement, person, account, membership, authority or Bafokeng/demo data was changed.


## S73 — Meeting pack notifications and invitee delivery

### Implemented
- [x] In-app notifications for publication, superseding, correction notes and withdrawal, delivered to verified recipients in the affected edition snapshot.
- [x] Existing governance inbox, authority rules and personal preferences reused; each event type is configurable. Notifications link to the affected pack and omit document contents and correction/withdrawal notes.
- [x] Existing notifications and preferences remain intact; no historical notifications backfilled.

### Outstanding
- [ ] External email, SMS and WhatsApp delivery, delivery receipts and retries.
- [ ] Browser acceptance with populated fixtures and verification of notification delivery and preference suppression.
- [ ] Vercel production deployment and live acceptance.

### Database
- Migration: `supabase/migrations/20270101200000_meeting_pack_notifications.sql`.
- Recipient and lifecycle-event triggers use the existing governance notification preference gate. No existing meeting or community data is seeded or modified.


## S74 — Meeting pack distribution tracker

### Implemented
- [x] Authority-admin distribution tracker at /official/meetings/pack/distribution, linked from the pack workspace.
- [x] Select a published edition and view snapshot recipient counts, recorded opens, receipt acknowledgements and required-paper acknowledgement progress.
- [x] Recipient-level outstanding acknowledgements and latest open time; publication lifecycle status shown.
- [x] Uses existing authority-scoped publication snapshots and acknowledgement events; no data seeded or changed.

### Outstanding
- [ ] Notification delivery and external delivery receipts are not tracked in this dashboard; inbox creation is not proof of delivery.
- [ ] Email, SMS and WhatsApp delivery, retry and receipt integration.
- [ ] Browser acceptance with populated fixtures; production deployment and live verification.
- [ ] Edition selector shows the latest 200 editions; pagination and export remain outstanding.


## S75 — Meeting pack distribution reports and exports

### Implemented
- [x] Authority-admin report linked from distribution tracker, with edition summary and all/outstanding recipient filters.
- [x] CSV export of selected register or outstanding subset, with spreadsheet formula escaping and private no-store response.
- [x] Print-friendly report (browser Print); paginated report reads with explicit failure on oversized reports rather than silently truncating.
- [x] Completion requires receipt and all required paper acknowledgements. Opens are not proof of receipt. No existing records changed.

### Outstanding
- [ ] Edition selector pagination (tracker currently lists latest 200).
- [ ] External delivery, retries and delivery receipts; in-app acknowledgement is not external delivery proof.
- [ ] Browser acceptance with populated fixtures and production deployment/live verification.
- [ ] CI verification of S75 after push.


## S76 — Meeting pack distribution follow-up

### Implemented
- [x] Authority-admin follow-up page linked from tracker, with outstanding progress and manual in-app reminders.
- [x] Verified recipients and active editions only; receipt and required-paper acknowledgements determine eligibility.
- [x] Transaction lock and 24-hour per-recipient cooldown; notification rules and preferences apply.
- [x] Administrator-readable reminder attempt history, including preference suppression; latest 100 shown.
- [x] Notification preference and authority rule option. No reminders sent during migration.

### Database
- Migration 20270101173853_meeting_pack_followup_reminders.sql adds reminder history and controlled RPC. No existing community or Bafokeng records changed.

### Outstanding
- [ ] Browser acceptance and populated fixture testing, including concurrent sends and preference suppression.
- [ ] External delivery, receipts and retries; notification creation is not proof of reading.
- [ ] Full reminder history pagination and edition selector pagination.
- [ ] CI and production verification.

## S77 — Meeting pack acknowledgement escalation management

### Implemented
- [x] Per-edition configurable deadline, enabled flag, cooldown and verified escalation recipient IDs.
- [x] Authority-admin dashboard with outstanding count, deadline status, manual escalation and recent attempt history.
- [x] Active editions only for escalation; transaction lock, per-recipient cooldown and notification preference gate.
- [x] Migration 20270101174348_meeting_pack_acknowledgement_escalation.sql; no existing community records changed.

### Outstanding
- [ ] Automatic scheduled escalation (currently manual), full history pagination and CSV export.
- [ ] Recipient picker (currently verified person IDs), notification preference UI for escalation event.
- [ ] Browser acceptance, concurrency and preference tests; CI and production verification.
- [ ] External delivery and delivery receipts.

## S78 — Automated meeting pack escalation processing

### Implemented
- [x] Hourly database scheduler checks enabled, overdue, active editions.
- [x] Per-edition opt-in automation and pause controls; disabled by default.
- [x] Existing recipient verification, notification preferences and cooldown apply; shared edition lock prevents duplicate manual/scheduled attempts.
- [x] Scheduled processing outcomes and notification counts in the administrator dashboard; per-edition failures recorded.
- [x] Migration 20270101174717_automated_pack_escalation.sql applied; cron registration verified. No existing community data changed or automation enabled.

### Outstanding
- [ ] End-to-end scheduled execution, failure recovery and concurrency acceptance with authorised test fixtures.
- [ ] Configurable scheduler frequency (currently hourly); history pagination, export and retention.
- [ ] Browser acceptance, CI and production verification; external delivery receipts.


## S79 — Meeting pack escalation reporting

### Implemented
- [x] Authority-admin edition-scoped reporting page linked from escalation management.
- [x] Paginated recipient attempt and scheduled-run histories with total counts.
- [x] Private, authority-scoped recipient history CSV export with spreadsheet escaping and explicit size limit.
- [x] No database migration or community data changes.

### Outstanding
- [ ] Recipient picker, resolution tracking and historical performance analytics.
- [ ] Scheduled-run CSV export, retention policy and failure recovery controls.
- [ ] Browser acceptance with authorised fixtures and CI verification.
- [ ] External delivery receipts and production acceptance.


## S80 — Escalation resolution and case management

### Implemented
- [x] Authority-admin case page, one case per publication edition.
- [x] Open, in-progress and resolved lifecycle; optional active authority official/admin assignment by user ID.
- [x] Required activity notes and resolution outcome; append-only application activity history.
- [x] Authority-scoped reads and controlled database writes with concurrent-update check.
- [x] Migration 20270101175544_pack_escalation_cases.sql applied; no existing community records changed.

### Outstanding
- [ ] Assignee picker and assignment notifications.
- [ ] Case history pagination, reporting and resolution analytics.
- [ ] Browser, concurrency and permission acceptance tests with authorised fixtures.
- [ ] CI and production verification.


## S81 — Escalation case register

### Implemented
- [x] Authority-admin register linked from distribution and escalation management.
- [x] Authority-wide status totals, status and assigned/unassigned filters, 25-row pagination and links to case detail.
- [x] Authority-scoped reads; errors shown rather than presenting failed counts as zero. No database migration or data changes.

### Outstanding
- [ ] Assignee picker, assignment notifications and per-official workload breakdown.
- [ ] Case history pagination, resolution performance analytics and case SLA definitions (publication acknowledgement deadlines are not case SLAs).
- [ ] Browser acceptance with authorised fixtures, permission testing, CI and production verification.


## S82 — Official assignment and workload

### Implemented
- [x] Active authority official selector in case management, with display names and active workload counts.
- [x] Authority-admin workload dashboard linked from case register; open and in-progress totals by eligible official.
- [x] Existing case activity displays available official names; inactive or unavailable assignees are identified as such.
- [x] Migration 20270101180914_pack_case_official_workload.sql adds authority-scoped, read-only workload RPC. No existing community data changed.

### Outstanding
- [ ] Assignment and reassignment notifications; assignment-specific history labels and full history pagination.
- [ ] Workload reporting for inactive assignees and case resolution performance analytics.
- [ ] Browser and permission acceptance with authorised fixtures; CI and production verification.


## S83 — Assignment notifications and official case inbox

### Implemented
- [x] Transactional in-app notification when a case is assigned or reassigned; previous assignee receives an assignment-changed notice.
- [x] Dedicated personal inbox with unread indicators, mark-as-read action and latest 100 notices.
- [x] Assigned official case view with authority- and assignee-scoped case detail and activity history; officials cannot update case status or assignments.
- [x] Notification and case-read RPCs verify the authenticated user and active authority membership; notification table has RLS and no direct client writes.
- [x] Migrations 20270101181258_pack_escalation_assignment_notifications.sql, 20270101181322_pack_assigned_case_official_read.sql, 20270101181338_pack_assigned_case_inbox_detail.sql applied. No existing community records changed; notifications are in-app only.

### Outstanding
- [ ] Email/SMS delivery and delivery receipts; in-app notices are not external delivery.
- [ ] Notification retention and pagination beyond latest 100; unread count badge in global navigation.
- [ ] Assignment notification preference controls and browser/concurrency/permission acceptance tests.
- [ ] CI and production verification.

---

## S84 — Governance notification centre (1 January 2027)

### Implemented
- [x] Added the official Notification Centre at `/official/notifications`, combining existing governance workflow notifications (meeting invitations/changes and resolution actions) with S83 case-assignment notifications.
- [x] Added all/unread filters, an exact unread total across matching records, individual mark-as-read and mark-all-as-read actions.
- [x] Added unread-count links in the official workspace sidebar, mobile navigation and workspace header. Platform administrators remain outside authority-scoped notifications.
- [x] The centre reads from the existing notification tables; it does not duplicate or migrate notification history.
- [x] Database RPCs enforce the authenticated user, active authority membership and, for person-based workflow notifications, a verified self person-account link in the same authority. Direct table writes are not exposed by the new interface.
- [x] Existing community notification preferences and authority workflow rules continue to govern future workflow notifications. S83 assignment notices remain in-app and do not claim email/SMS delivery.
- [x] No existing notification, person, meeting, resolution, case, membership, authority or Bafokeng/demo record was seeded or modified.

### S84 database changes
- Migration: `supabase/migrations/20270101201500_governance_notification_centre.sql`.
- Added `my_official_notification_centre()`, `my_official_notification_unread_count()`, `mark_official_notification_read(text,uuid)` and `mark_all_official_notifications_read()`.
- All four functions use a fixed empty search path, explicit authenticated execution grants and row-level ownership checks. No new table or storage bucket was created.

### S84 limitations and outstanding
- [ ] The unified official centre currently includes governance workflow and meeting-pack case assignment notifications. Succession, document, workforce leave and community announcement streams remain in their existing Community Portal notification centre until their official-recipient rules are explicitly defined.
- [ ] The list shows the latest 200 notifications; cursor pagination, archive, retention and configurable digest/quiet hours remain outstanding.
- [ ] The existing personal preference controls do not yet include S83 case-assignment notices or all notification categories in a single preference screen.
- [ ] Email, SMS and WhatsApp delivery, consent, provider integration, retry queues and delivery receipts remain outstanding.
- [ ] Browser acceptance with populated authorised fixtures, multi-authority account checks, mark-all concurrency checks and production verification remain outstanding.
- [ ] CI must pass after this commit. No Vercel deployment triggered.

### S84 verification record
- Supabase migration applied successfully. Function signatures and authenticated EXECUTE grants were verified.
- The first migration attempt exposed an SQL ordering alias issue and was corrected before successful application; no partial schema change was left behind by the failed attempt.
- S83 GitHub Actions run 53178995234 initially failed ESLint. The follow-up S84 validation run 53179678575 passed ESLint but exposed TypeScript errors in the S83 inbox. These were corrected; final S84 run 53179944093 passed ESLint, TypeScript and production build.
- No existing community or Bafokeng/demo records were changed. No Vercel deployment triggered.

---

## S85 — Official notification preferences and delivery foundations (1 January 2027)

### Implemented
- [x] Added `/official/notifications/preferences` for officials to control in-app case-assignment notices.
- [x] Preference is authority-scoped and user-scoped; a user can change only their own setting for an authority where they currently hold an active membership.
- [x] Case-assignment notifications are enabled by default for existing and new officials unless they explicitly opt out.
- [x] Official notification centre, unread count and mark-all-as-read respect the in-app case-assignment preference. Assignment records remain retained when an official hides this notification category; changing preference does not alter assignment or case workflow.
- [x] Added links to preferences from official navigation and notification centre.
- [x] Email and SMS are clearly marked unavailable and remain disabled. No external messages are sent or implied.
- [x] Added a database table with RLS, authenticated-only grants and active-membership checks. No preference rows are pre-seeded.
- [x] S84 CI run 53179944093 passed ESLint, TypeScript and production build.

### S85 database changes
- Migration: `supabase/migrations/20270101203000_official_notification_preferences.sql`.
- Added `makgotla.official_notification_preferences`, keyed by authority, user and category; current supported category is `case_assignment`.
- Updated `my_official_notification_centre()`, `my_official_notification_unread_count()` and `mark_all_official_notifications_read()` to respect the preference.
- Existing workflow notification preferences remain unchanged and continue to apply to their person-linked event categories.
- No external contact details, channel consent, delivery jobs or provider credentials are stored by this milestone.

### S85 outstanding
- [ ] Extend official preference controls to other official-recipient categories after each category's recipient/authority scope is defined.
- [ ] Unify existing community governance and workforce preference screens without changing their existing person-account link rules.
- [ ] Email/SMS/WhatsApp: verified destinations, explicit channel-specific consent, unsubscribe/STOP processing, templates, provider integration, retry/backoff, idempotency and delivery receipts.
- [x] S86 durable provider-neutral outbox and delivery-attempt ledger created; queue remains empty and no worker/provider is active.
- [ ] Provider worker, consent-gated enqueue path and delivery receipts.
- [ ] Preference audit history and bulk category controls.
- [ ] Browser acceptance for enabled/disabled preferences, multi-authority accounts, expired memberships and concurrent updates.
- [x] S85 GitHub Actions run 53180566904 passed ESLint, TypeScript and production build.
- [ ] S85 browser acceptance with authorised fixtures and production verification.

### S85 safety and data record
- Migration applied successfully. RLS policies and table grants were verified.
- No notification history, person records, memberships, cases, assignments, authority records or Bafokeng/demo data were seeded, deleted or modified.
- No email/SMS provider was configured; no external message was sent. No Vercel deployment triggered.


---

## S86 — Official notification delivery outbox foundation (1 January 2027)

### Implemented
- [x] Added a provider-neutral official notification delivery outbox for email and SMS channels, currently scoped to case-assignment notification references.
- [x] Added idempotency keys and a second uniqueness guard on authority, source notification and channel to prevent duplicate delivery jobs.
- [x] Added queue lifecycle fields for pending, processing, sent, failed and cancelled states, including attempt limits, retry scheduling, processing leases and provider references.
- [x] Added a separate delivery-attempt ledger recording attempt number, outcome, provider reference, error code, duration and timestamp.
- [x] Both tables have RLS enabled and no client-facing policies. Table privileges are explicitly revoked from public, anon and authenticated; only service_role receives table access.
- [x] No destination address or phone number is copied into the queue. A future worker must resolve a verified destination at dispatch time and enforce current channel consent and opt-out state.
- [x] Migration applied and verified. Both tables are empty; no messages have been queued or sent.

### S86 database changes
- Migration: `supabase/migrations/20270101210000_official_notification_delivery_outbox.sql`.
- Added `makgotla.official_notification_delivery_outbox` and `makgotla.official_notification_delivery_attempts`.
- Added partial due-work index and authority/recipient history index.
- No security-definer functions, public endpoints, scheduled jobs, provider credentials or storage buckets were added.

### S86 limitations and outstanding
- [ ] Implement a server-side worker with bounded batch claiming, lease expiry recovery, retry/backoff, dead-letter handling and provider webhook reconciliation.
- [ ] Implement verified email/mobile destination resolution, channel-specific consent evidence, unsubscribe/STOP processing and suppression checks before enqueue or dispatch.
- [ ] Select and configure an email/SMS provider; add secrets only through the hosting provider's encrypted environment settings.
- [ ] Add notification templates, localisation, rate limits, provider health monitoring and delivery receipt handling.
- [ ] Add an authority-admin delivery health view without exposing recipient contact details or provider secrets.
- [ ] Add authorised integration tests for idempotency, concurrent workers, lease expiry, retry exhaustion, revoked consent and provider callbacks.
- [x] S86 CI run 53181312997 passed ESLint, TypeScript and production build; production/browser verification remains outstanding.

### S86 safety and data record
- The migration created schema objects only. Existing notification history, users, contacts, preferences, memberships, cases, assignments, authority records and Bafokeng/demo data were not modified.
- The queue and attempt ledger contain zero rows. No external message was sent.
- Supabase security advisor reports the two new tables under its informational `rls_enabled_no_policy` finding. This is intentional: the tables are service-role-only, have no authenticated/anon grants and expose no user policies. The advisor also reports pre-existing findings on other Makgotla tables/functions; those were not changed in S86.
- No Vercel deployment triggered.


## S87 — Consent and verified contact management (1 January 2027)

### Implemented
- [x] Added authority-scoped, user-controlled email and SMS consent for official case-assignment notices.
- [x] Consent can be granted only when the matching Supabase Auth email or phone identity is present and confirmed. The database function independently verifies this against auth.users; the server action also checks auth.getUser().
- [x] Added separate grant/withdraw actions, a required explicit acknowledgement checkbox, versioned terms identifier 2027-01-v1, grant/revocation timestamps and append-only consent event history.
- [x] Consent changes require an active authority_admin or governance_official appointment for the selected authority. Platform-only administrators cannot grant authority-scoped channel consent.
- [x] Consent records are scoped to the signed-in user and active authority membership. No client direct-write privileges are granted; state changes use a narrowly scoped authenticated RPC.
- [x] UI displays masked contact details and verification state. Email addresses and mobile numbers are not copied into Makgotla consent tables.
- [x] Existing in-app preference remains separate and unchanged. Email/SMS delivery remains disabled; granting consent does not queue or send messages.
- [x] S86 GitHub Actions run 53181312997 passed ESLint, TypeScript and production build.

### S87 database changes
- Migrations: supabase/migrations/20270101212000_official_notification_channel_consent.sql and supabase/migrations/20270101213000_official_notification_consent_grants_hardening.sql.
- The follow-up hardening migration explicitly revokes all direct authenticated table writes and re-grants SELECT only; writes are performed only by the consent RPC.
- Added makgotla.official_notification_channel_consents for current state and makgotla.official_notification_channel_consent_events for append-only grant/withdrawal history.
- Added makgotla.set_official_notification_channel_consent(uuid,text,boolean,text). The SECURITY DEFINER function uses an empty search path, derives the user from auth.uid(), validates active appointment, supported channel and terms version, and checks current Auth verification before granting. EXECUTE is revoked from public/anon and granted only to authenticated.
- RLS is enabled on both tables. Authenticated users can read only their own rows while their appointment is active; direct writes are not granted. The function is the only supported write path.
- Contact values are not duplicated. The consent record captures the Auth identity updated_at timestamp at grant time so a future worker can conservatively require re-consent after account identity changes.

### S87 limitations and outstanding
- [ ] Implement dispatch-time suppression: require current active consent, current verified destination and unchanged Auth identity timestamp before each attempt.
- [ ] Add account contact update/verification flows if not already available in account settings.
- [ ] Add provider-specific unsubscribe links and SMS STOP/HELP inbound processing; local withdrawal alone is not a provider-level opt-out.
- [ ] Select/configure email/SMS provider and implement worker, retries, receipts and bounce/complaint handling.
- [ ] Legal review of consent wording, privacy notice, retention and POPIA operator/provider arrangements before production delivery.
- [ ] Authorised integration tests for unverified identities, expired appointments, cross-authority access, re-consent after identity change, repeated grant/withdraw and race conditions.
- [ ] Browser acceptance and production verification. No Vercel deployment triggered.

### S87 safety and data record
- Migration creates empty consent and event tables; no consent was presumed and no users were opted in.
- No contact details, notification history, memberships, authority records, cases, assignments or Bafokeng/demo data were modified.
- No outbox jobs were created and no external message was sent. Provider delivery remains disabled.


## S88 — Consent-gated notification enqueue and dispatch claims (1 January 2027)

### Implemented
- [x] Added a service-role-only enqueue RPC for case-assignment notification records. It creates email/SMS outbox jobs only where the destination is currently present and verified, explicit channel consent is active, the consent's captured Auth identity timestamp still matches, and the recipient has an active authority appointment.
- [x] Enqueue is idempotent using the outbox's source/channel uniqueness constraints and deterministic idempotency key. Repeated enqueue calls do not create duplicate jobs.
- [x] Added a bounded batch claim RPC (1–50 jobs) using row locks with SKIP LOCKED, processing leases and a 15-minute stale-lease recovery window.
- [x] Claim re-checks consent, destination verification, identity timestamp, active appointment and source notification ownership immediately before returning a job. Jobs failing any gate are cancelled with a suppression code and are not returned.
- [x] Claim returns the current destination only in the service-role RPC result; no destination is stored in the outbox tables or exposed to authenticated users.
- [x] Both RPCs use SECURITY DEFINER with an empty search path; EXECUTE is revoked from public, anon and authenticated and granted only to service_role.
- [x] S87 CI run 53182787963 passed ESLint, TypeScript and production build.

### S88 database changes
- Migration: supabase/migrations/20270101214000_official_notification_consent_gated_dispatch.sql.
- Added makgotla.enqueue_official_notification_deliveries(uuid) and makgotla.claim_official_notification_deliveries(integer).
- Existing outbox and attempt tables are unchanged. No provider secrets, destination columns, schedules, triggers or external endpoints were added.
- Supabase advisor still reports pre-existing project-wide security findings, including existing SECURITY DEFINER functions callable by authenticated users and RLS-enabled tables without policies. The new S88 RPCs are explicitly service-role-only. Existing findings were not broadly modified as part of this milestone.

### S88 limitations and outstanding
- [x] S90 connects the consent-gated enqueue RPC to the transactional case-assignment notification path; notification and eligible outbox rows commit or roll back together.
- [ ] Implement a worker that calls the claim RPC, renders approved templates and sends through a selected provider.
- [ ] Add a final consent/verification re-check immediately before provider submission and provider-level suppression handling. A database check cannot make a third-party send atomic with a concurrent consent withdrawal.
- [x] S89 added lease-token-guarded completion/retry/dead-letter RPCs, lease recovery and one attempt-ledger row per worker attempt; see S89.
- [ ] Implement provider webhooks, bounce/complaint handling, SMS STOP/HELP and unsubscribe links.
- [ ] Add authorised tests for missing/revoked consent, identity changes, inactive appointments, duplicate enqueue, batch bounds, concurrent claimers and expired leases.
- [ ] Configure provider credentials only in encrypted hosting secrets after provider selection and privacy/legal review.
- [ ] Browser acceptance and production verification. No Vercel deployment triggered.

### S88 safety and data record
- Migration creates/updates functions only. No users were opted in, no outbox jobs were enqueued, and no external message was sent.
- Existing notification history, contacts, memberships, authority records, cases, assignments and Bafokeng/demo data were not modified.
- Destination addresses are returned only to service-role callers at claim time and are not persisted to the outbox.
- Provider delivery remains inactive until a worker/provider is explicitly configured.


---

## S89 — Notification delivery lifecycle and dead-letter handling (1 January 2027)

### Implemented
- [x] Added a lease-token-guarded completion RPC. Only the worker holding the current processing lease can mark a job sent; stale workers receive a false result and cannot overwrite a newer claim.
- [x] Successful completion records the attempt number, provider name, provider message reference and optional duration in the delivery-attempt ledger, then clears the processing lease.
- [x] Added a failure RPC that distinguishes retryable from permanent failures, validates safe bounded error codes, records the attempt outcome and clears the lease.
- [x] Retryable failures return to pending with exponential backoff (one minute, then five-minute multiples) capped at six hours. Permanent failures move to failed. Retryable failures at the configured attempt limit move to dead_letter.
- [x] Added bounded stale-lease recovery (1–200 rows). Expired processing leases are returned to pending with backoff or moved to dead_letter when attempts are exhausted; recovery is recorded in the attempt ledger as worker_lease_expired.
- [x] Added dead_letter to the outbox status constraint. Existing idempotency and attempt-limit controls remain in place.
- [x] All three new RPCs use SECURITY DEFINER with an empty search_path; EXECUTE is revoked from public, anon and authenticated and granted only to service_role.
- [x] S88 GitHub Actions run 53183264926 passed ESLint, TypeScript and production build.
- [x] Database verification confirmed all three functions are service-role-only, fixed-search-path functions. A stale completion probe returned false. Recovery processed zero rows and both outbox and attempt tables remain empty.

### S89 database changes
- Migration: `supabase/migrations/20270101215000_official_notification_delivery_lifecycle.sql`.
- Added `makgotla.complete_official_notification_delivery(uuid,uuid,text,text,integer)`.
- Added `makgotla.fail_official_notification_delivery(uuid,uuid,text,boolean,text,text,integer)`.
- Added `makgotla.recover_expired_official_notification_delivery_leases(integer)`.
- Extended the outbox status constraint to include `dead_letter`. No new tables, columns, triggers, schedules, public endpoints or provider integrations were added.

### S89 limitations and outstanding
- [x] S90 connects the consent-gated enqueue RPC to the transactional assignment-notification creation path; see S90.
- [ ] Build and deploy a server-side worker to claim jobs, perform the final consent/identity/appointment check immediately before provider submission, render approved templates and call a selected email/SMS provider. A database check cannot make a third-party send atomic with a concurrent consent withdrawal.
- [ ] Select and configure providers; add secrets only through encrypted hosting environment settings after privacy/legal review.
- [ ] Add provider webhooks and reconciliation for delivered, bounced, complained, rejected and SMS STOP/HELP events; implement provider-level unsubscribe/suppression.
- [ ] Add notification templates, localisation, rate limits, provider health monitoring and an authority-admin delivery health view that never exposes contact details or provider secrets.
- [ ] Add authorised integration tests for success, retry, permanent failure, retry exhaustion, duplicate completion, stale lease tokens, concurrent recovery, revoked consent and provider callbacks.
- [ ] Legal review of consent wording, privacy notice, retention and POPIA operator/provider arrangements before production delivery.
- [ ] Browser acceptance and production verification. No Vercel deployment triggered.

### S89 safety and data record
- Migration changed the outbox status constraint and added service-role-only functions. It did not enqueue or send notifications.
- Verification confirmed zero outbox rows and zero delivery-attempt rows. The stale-token probe made no data changes; the recovery routine processed zero jobs.
- No user consent, Auth identity, contact detail, notification history, membership, case, assignment, authority or Bafokeng/demo record was modified.
- No provider credentials were added and no external message was sent. No Vercel deployment triggered.


---

## S90 — Transactional case-assignment notification enqueue (1 January 2027)

### Implemented
- [x] Updated `makgotla.save_pack_escalation_case` so each newly-created assignment, reassignment or unassignment notification invokes `makgotla.enqueue_official_notification_deliveries` within the same database transaction.
- [x] The source notification row is inserted first; the consent-gated enqueue RPC then creates eligible email/SMS outbox rows using the existing active-consent, current Auth identity, verified destination and active appointment checks.
- [x] If any part of the case update, notification insert or enqueue operation fails, PostgreSQL rolls back the whole transaction. This prevents an assignment notification being committed without its corresponding eligible enqueue operation, or an orphaned outbox row being committed.
- [x] The existing case-authorisation, authority scoping, active-official assignee validation, optimistic concurrency check, resolved-case protection, case event history and in-app notification behaviour are preserved.
- [x] The enqueue function remains service-role-only for direct API callers. The case-save function is SECURITY DEFINER and owned by postgres; its owner can call the internal enqueue function while authenticated users cannot call enqueue directly.
- [x] S89 GitHub Actions run 53184696889 passed ESLint, TypeScript and production build.
- [x] Database verification confirmed the case-save function retains an empty search_path, remains callable by authenticated users as before, contains two enqueue call sites (new assignee and previous assignee), and direct anon execution is false.
- [x] Database verification found zero assignment-notification rows, zero outbox rows and zero attempt rows. No existing operational records were used as test fixtures.

### S90 database changes
- Migration: `supabase/migrations/20270101220000_pack_escalation_transactional_notification_enqueue.sql`.
- Replaced the body of `makgotla.save_pack_escalation_case(uuid,text,uuid,text,timestamptz)` to call the existing enqueue RPC for both sides of an assignment change.
- No tables, columns, policies, triggers, schedules, provider integrations or secrets were added.

### S90 limitations and outstanding
- [ ] Run an authorised end-to-end test using dedicated fictional test authority/users with explicit email/SMS consent, including assignment, reassignment and unassignment; verify outbox idempotency and rollback behaviour without touching Bafokeng records.
- [x] S91 adds an authenticated server-side worker endpoint in dry-run-only mode, with leased claiming, final consent/identity/destination/appointment revalidation and safe lease release; live provider submission remains disabled.
- [ ] Select/configure email and SMS providers and store secrets only in encrypted hosting environment settings after privacy/legal review.
- [ ] Add provider webhooks and reconciliation for delivery, bounce, complaint, rejection and SMS STOP/HELP events; implement provider-level suppression.
- [ ] Add templates, localisation, rate limits, provider health monitoring and an authority-admin delivery health view that does not expose contact details or provider secrets.
- [ ] Complete authorised integration tests for success, retry, permanent failure, retry exhaustion, duplicate completion, stale lease tokens, concurrent claimers/recovery, revoked consent and provider callbacks.
- [ ] Complete POPIA/privacy/legal review, browser acceptance and production verification. No Vercel deployment triggered.

### S90 security/advisor notes
- Supabase security advisors continue to report existing project-wide findings, including authenticated-callable SECURITY DEFINER functions and RLS-enabled tables without policies. The case-save function was already an authenticated SECURITY DEFINER entry point before S90; S90 preserves its existing access contract and does not grant authenticated users direct access to the enqueue RPC.
- S90 does not broaden direct access to outbox tables or delivery RPCs. The delivery pipeline remains inactive unless a user has explicitly opted in and a future service-role worker is configured.

### S90 safety and data record
- The migration replaced one function body only. It did not invoke the case-save function or create any case, notification or outbox records.
- Verification counts were zero for assignment notifications, outbox rows and delivery-attempt rows.
- No community, authority, membership, consent, contact, case, assignment or Bafokeng/demo data was modified.
- No email or SMS was sent, no provider credentials were added and no Vercel deployment triggered.


---

## S91 — Server-side notification worker foundation (1 January 2027)

### Implemented
- [x] Added `POST /api/internal/notification-worker`, a Node.js server route protected by a dedicated bearer secret checked with a constant-time comparison.
- [x] The endpoint is not a public user-facing action. Requests without the configured secret receive HTTP 401. GET requests are rejected.
- [x] Added a bounded batch size (1–10; default 10) and disabled caching on all responses.
- [x] Worker calls the existing service-role-only claim RPC, which leases eligible outbox jobs and returns the verified destination only to the server process.
- [x] Added a final database eligibility check bound to the active lease token. It rechecks current consent, identity timestamp, verified destination equality, active authority appointment and source notification linkage. It returns only a boolean; it does not return contact details.
- [x] Added a dry-run finalisation RPC. Eligible jobs are returned to pending, their claim-only attempt increment is reversed, and the lease is cleared. Jobs failing the final recheck are cancelled and marked with a non-PII suppression code. Stale lease tokens return lease_lost.
- [x] The worker response reports aggregate counts only. It does not return recipient IDs, destinations, notification content, lease tokens or provider details.
- [x] The worker logs generic stage errors only and never logs destination, message content, user ID or lease token.
- [x] Live mode is explicitly rejected. Provider submission count and messages sent are always zero in this release. No provider SDK or credentials were added.
- [x] Supabase RPCs use SECURITY DEFINER with an empty search_path; EXECUTE is revoked from public, anon and authenticated and granted only to service_role.
- [x] S90 GitHub Actions CI and GitHub Pages workflows both passed. S91 CI run 53186159875 passed ESLint, TypeScript and production build; GitHub Pages workflow 53186158313 also passed build and deploy.
- [x] No Vercel deployment was triggered; this repository currently has automatic Vercel Git deployments disabled.

### S91 files and database changes
- Route: `src/app/api/internal/notification-worker/route.ts`.
- Migration: `supabase/migrations/20270101221000_official_notification_worker_dry_run.sql`.
- Added `makgotla.validate_official_notification_delivery(uuid,uuid,text)`.
- Added `makgotla.finish_official_notification_dry_run(uuid,uuid,boolean)`.
- No tables, columns, policies, triggers, schedules, provider integrations or credentials were added.

### S91 runtime configuration
- `SUPABASE_SECRET_KEY`: existing server-only Supabase secret key used by `createAdminClient`; never expose through a `NEXT_PUBLIC_` variable.
- `NEXT_PUBLIC_SUPABASE_URL`: existing Supabase project URL, already required by the admin client.
- `NOTIFICATION_WORKER_SECRET`: a new high-entropy bearer secret that must be configured in the hosting environment before the endpoint can be called.
- `NOTIFICATION_WORKER_MODE`: must be exactly `dry_run`; defaults to `dry_run`. Any other value is rejected. Live mode is not implemented.
- No worker secret or Supabase secret was created, stored or deployed as part of S91. The route will return 401 until a valid worker secret is configured, and the admin client will fail closed if the existing server configuration is missing.

### S91 limitations and outstanding
- [ ] Configure `NOTIFICATION_WORKER_SECRET` in encrypted hosting environment settings and test the endpoint using a dedicated authorised operator; do not put secrets in GitHub or client-side variables.
- [ ] Add a controlled scheduler/cron invocation with concurrency limits, monitoring and alerting. The endpoint is not scheduled by S91.
- [ ] Before any provider call is implemented, call the final eligibility RPC immediately before submission and define handling for the unavoidable race between a consent withdrawal and a third-party provider accepting a message.
- [ ] Select email/SMS providers, complete POPIA/operator review, configure credentials and implement provider-specific adapters and approved templates.
- [ ] Implement provider callbacks, delivery reconciliation, bounce/complaint handling, SMS STOP/HELP and provider-level suppression.
- [x] S92 adds automated Node test coverage for worker authentication, batch validation, dry-run-only behaviour, final-check deferral and service-role-only SQL function contracts. [ ] Authorised end-to-end tests with fictional test authority/users are still required for claim, dry-run release, consent withdrawal, identity change, appointment expiry, stale lease, concurrent worker and failure recovery.
- [ ] Add rate limits, delivery metrics, retention controls and an authority-admin delivery health view without exposing contact data or provider secrets.
- [ ] Browser acceptance and production verification. No Vercel deployment triggered.

### S91 security and safety record
- The worker route requires a separate bearer secret and uses the server-only Supabase admin client. The Supabase service key is never sent to the browser.
- Database eligibility is rechecked under the exact current lease. The dry-run finaliser is lease-token guarded and cannot release or cancel another worker's lease.
- Dry-run processing does not write delivery-attempt ledger rows, does not consume a delivery retry, and does not call a provider.
- The S91 migration created only two service-role-only functions. It did not claim any jobs or modify any outbox rows.
- No user consent, Auth identity, contact details, notification content, appointment, case, assignment, authority or Bafokeng/demo data was changed.
- No email or SMS was sent. No provider credentials or worker secret were added. No Vercel deployment triggered.


### S91 verification update
- GitHub Actions CI run: [53186159875](https://github.com/PakoMathibe/traditional-governance-portal/actions/runs/53186159875) — passed dependency installation, ESLint, TypeScript and production build.
- GitHub Pages workflow: [53186158313](https://github.com/PakoMathibe/traditional-governance-portal/actions/runs/53186158313) — build and deploy jobs passed. This is the repository's Pages workflow, not a Vercel deployment.


---

## S92 — Notification worker testing and operational readiness (1 January 2027)

### Implemented
- [x] Extracted worker bearer-token comparison into a small server-side utility using Node's constant-time `timingSafeEqual` comparison after equal-length validation.
- [x] Extracted bounded batch-size parsing. The default is 10 and only integer values from 1 to 10 are accepted.
- [x] Added a Node built-in test suite; no additional test framework or runtime dependency was installed.
- [x] Added `npm test` to the mandatory GitHub Actions CI workflow so tests run on every push and pull request to `main`.
- [x] Added `npm test` to the project scripts.
- [x] Tests cover exact bearer match, missing/empty/wrong/different-length tokens, absent batch default, lower/upper bounds, invalid batch sizes, auth-before-admin-client ordering, dry-run-only/no-provider boundary, failed final-check deferral, and database function hardening/grants.
- [x] Worker request parsing now rejects malformed non-empty JSON. An empty request body uses the default batch size.
- [x] A failed final eligibility RPC or dry-run finalisation no longer silently disappears from the aggregate response. It is counted as deferred and left under its lease for the existing bounded expiry-recovery process. It is never treated as eligible and is never sent.
- [x] S91's dry-run mode and service-role-only database functions remain unchanged in their permissions and safety boundary.
- [x] No new database migration or schema change was required for S92.

### S92 files
- `src/lib/notification-worker/worker-utils.mjs`
- `src/lib/notification-worker/worker-utils.d.mts`
- `src/app/api/internal/notification-worker/route.ts`
- `tests/notification-worker.test.mjs`
- `package.json` (`npm test` script)
- `MAKGOTLA-SYSTEM-REFERENCE.md`

### S92 outstanding
- [ ] Run controlled end-to-end tests using authorised fictional test authority/users. No synthetic records were created in the live database in S92.
- [ ] Test actual concurrent claimers and expired lease recovery against isolated test rows in a non-production environment.
- [ ] Configure a dedicated worker secret and verify HTTP 401/400/503/200 behaviour in a controlled hosting environment.
- [x] S93 adds a 15-minute GitHub Actions schedule (dormant until its two repository secrets are configured), database concurrency/minimum-interval gates, a default-disabled/default-paused worker control, run history and aggregate monitoring. [ ] External alert delivery and an admin dashboard remain outstanding.
- [ ] Select and integrate email/SMS providers only after privacy/operator review and explicit approval.
- [ ] Browser/production acceptance. No Vercel deployment triggered.

### S92 verification and safety
- Unit tests are self-contained and use Node's built-in `node:test`; they do not require Supabase credentials or alter any database records. The CI workflow runs them on every push and pull request to `main`.
- Database verification is limited to read-only privilege/function metadata checks and stale-lease probes using random, non-existent UUIDs.
- No existing Bafokeng/demo data, authority, membership, consent, contact details, notification, case or assignment was changed.
- No email or SMS was sent; no provider credential, worker secret or schedule was created.
- No Vercel deployment triggered.


### S92 verification results
- GitHub Actions CI run: [53188444775](https://github.com/PakoMathibe/traditional-governance-portal/actions/runs/53188444775) — passed ESLint, all notification worker tests, TypeScript and production build.
- GitHub Pages workflow: [53188443083](https://github.com/PakoMathibe/traditional-governance-portal/actions/runs/53188443083) — build and deploy jobs passed. This is the Pages workflow, not a Vercel deployment.
- Supabase runtime probes using non-existent UUIDs returned `false` for final eligibility and `lease_lost` for stale finalisation. These probes did not match or update any real outbox row.
- Read-only database verification confirmed both S91 worker functions are SECURITY DEFINER with empty search_path, no EXECUTE for anon/authenticated, and EXECUTE for service_role only. Outbox, attempt ledger and source notification counts remained zero.


---

## S93 — Notification worker scheduling and operational monitoring (1 January 2027)

### Implemented
- [x] Added a GitHub Actions scheduled workflow running every 15 minutes, with a manual dispatch option and non-overlapping workflow concurrency.
- [x] Scheduler calls the protected worker endpoint using repository Actions secrets `NOTIFICATION_WORKER_URL` and `NOTIFICATION_WORKER_SECRET`. If either is absent, the schedule exits safely without making a request.
- [x] Added a database operational control row. Initial state is `enabled=false` and `paused=true`; scheduling alone cannot run the worker.
- [x] Added explicit enable/disable and pause/resume controls. Both enable and resume are required before a run can proceed.
- [x] Added configurable batch size (1–10) and minimum run interval (900–86,400 seconds).
- [x] Added an atomic database start gate with a row lock, active-run lease and minimum-interval enforcement. Concurrent invocations are skipped; expired worker-run leases are recorded as failed before a new run is allowed.
- [x] Added run history for scheduled/manual, completed/failed/skipped invocations, skip reasons, counts, timestamps and bounded error codes.
- [x] Added aggregate 24-hour metrics and the latest 20 run records. Monitoring responses contain no recipient contact details, message content or provider secrets.
- [x] Added a separately bearer-protected control/status endpoint at `/api/internal/notification-worker/control`, using `NOTIFICATION_WORKER_CONTROL_SECRET` rather than the scheduler's `NOTIFICATION_WORKER_SECRET`.
- [x] Worker run completion records claimed, eligible, suppressed, lease-lost and deferred counts. Provider submissions and messages sent are constrained to zero.
- [x] Operational tables have RLS enabled and no direct access for public, anon or authenticated roles. Operational RPCs are SECURITY DEFINER with an empty search_path and EXECUTE is service_role-only.
- [x] S93 remains dry-run only. No email/SMS provider or provider submission path was introduced.

### S93 files and database changes
- `supabase/migrations/20270101222000_notification_worker_operations.sql`
- `src/app/api/internal/notification-worker/route.ts`
- `src/app/api/internal/notification-worker/control/route.ts`
- `.github/workflows/notification-worker.yml`
- `tests/notification-worker.test.mjs`
- Database tables: `official_notification_worker_runs`, `official_notification_worker_control`, `official_notification_worker_control_events`.
- Database RPCs: `begin_official_notification_worker_run`, `finish_official_notification_worker_run`, `get_official_notification_worker_status`, `set_official_notification_worker_control`.

### S93 activation requirements — deliberately not completed
- [ ] Add `NOTIFICATION_WORKER_URL` and `NOTIFICATION_WORKER_SECRET` as encrypted GitHub Actions repository secrets. The URL must be the full protected worker endpoint URL.
- [ ] Configure a separate high-entropy `NOTIFICATION_WORKER_CONTROL_SECRET` in the hosting environment for operator status/control calls; do not reuse the scheduler secret.
- [ ] Add the same high-entropy `NOTIFICATION_WORKER_SECRET` and existing Supabase server credentials to the hosting environment. No secret was generated or copied by this milestone.
- [ ] Deploy the application before expecting the new route to exist. No Vercel deployment was triggered.
- [ ] Verify the protected endpoint and control/status route in a controlled environment.
- [ ] Explicitly enable and resume the worker only after operational acceptance. It currently remains disabled and paused.
- [ ] Add external alert delivery and an administrator-facing monitoring dashboard. S93 provides aggregate API monitoring and GitHub workflow run history, not external alerts.
- [ ] Configure log retention, metrics retention and operational on-call ownership.
- [ ] Run isolated end-to-end tests for concurrency, cooldown, lease expiry, pause/disable during a run and recovery.

### S93 verification and safety
- GitHub Actions unit tests include schedule configuration, separate bearer-authentication route contracts, worker start-gate ordering, dry-run constraints, operational control allowlists, database default-off/default-paused settings and service-role-only RPC permissions.
- The worker schedule is committed but remains dormant until the two GitHub Actions secrets are added. The database control row is independently disabled and paused by default.
- The existing worker final consent/identity/verified-destination/appointment recheck and lease-token dry-run disposition are retained.
- No test authority, membership, consent, contact, case, assignment, outbox or delivery-attempt data was created or changed.
- No email or SMS was sent. No provider credentials, worker bearer secret or Vercel environment variable was created.
- No Vercel deployment triggered.


### S93 verification results
- GitHub Actions CI: [53189544745](https://github.com/PakoMathibe/traditional-governance-portal/actions/runs/53189544745) — passed ESLint, notification worker tests, TypeScript and production build on the final S93 commit.
- GitHub Pages workflow: [53189542769](https://github.com/PakoMathibe/traditional-governance-portal/actions/runs/53189542769) — build, status report and Pages deployment jobs passed. This does not deploy to Vercel.
- Read-only database verification confirmed the singleton control row remains `enabled=false`, `paused=true`, batch size 10, minimum interval 900 seconds, with no active run.
- Status RPC returned zero runs and zero sent messages. No test run was created during verification.
- All four S93 RPCs are SECURITY DEFINER with an empty search_path; EXECUTE is denied to anon/authenticated and granted to service_role only.
- Supabase security advisors still report existing project-wide findings (90 authenticated SECURITY DEFINER functions and leaked-password protection disabled). The three new private worker tables produce the expected informational `RLS enabled with no policy` findings: no client role is granted direct access, and the worker uses service-role-only RPCs. These broader findings were not changed as part of S93.


---

## S94 — Notification Worker Operations Dashboard (1 January 2027)

### Implemented
- [x] Added a platform-administrator-only operations dashboard at `/official/platform/notification-operations`.
- [x] The dashboard checks the signed-in identity and active platform-administrator appointment on every page request. Authority administrators and governance officials are denied.
- [x] Server actions repeat platform appointment verification before every control change. No worker bearer secret or Supabase service-role credential is exposed to the browser.
- [x] Added worker state, active-run indicator, batch size, minimum interval and last-started information.
- [x] Added 24-hour aggregate metrics: run totals, completed, failed, skipped, claimed, eligible, suppressed, deferred and sent counts.
- [x] Added latest 20 execution records with trigger, status, timestamps, counts and bounded skip/error codes.
- [x] Added operational controls for enable/disable, pause/resume and batch/interval configuration. Enabling and resuming remain separate actions.
- [x] Added audit attribution to control changes: platform administrator user ID or protected worker-secret source. Control history records previous and new settings.
- [x] Preserved the protected secret-based control API for automation; it records `worker_secret` as the actor source and cannot impersonate a user.
- [x] Kept the worker dry-run only. Dashboard controls do not activate email/SMS delivery or bypass consent and destination checks.
- [x] Added tests for platform appointment checks, server-side privileged client use, actor attribution, migration hardening and secret non-exposure.

### S94 files and database changes
- `src/app/official/platform/notification-operations/page.tsx`
- `src/app/official/platform/notification-operations/actions.ts`
- `src/app/official/page.tsx` — platform workspace entry point.
- `src/app/api/internal/notification-worker/control/route.ts` — actor source recorded for protected machine actions.
- `supabase/migrations/20270101223000_notification_worker_dashboard_audit.sql`
- `tests/notification-worker.test.mjs`
- Extended `official_notification_worker_control_events` with `actor_user_id` and `actor_source`.
- Extended `set_official_notification_worker_control` to require actor attribution for platform-admin changes.
- Extended `get_official_notification_worker_status` with the latest 20 control-audit events.

### S94 limitations and outstanding work
- [ ] Configure the hosting secrets and GitHub Actions secrets described in S93 before scheduled invocation can run.
- [ ] Verify the dashboard using an existing platform administrator account and confirm authority officials cannot access it.
- [ ] Add a formal platform permission catalogue entry for notification-worker operations when the platform-level permission catalogue is extended to cover this operations surface. Current access is gated by an active platform-administrator appointment.
- [ ] Add external alert delivery and retention policies for operational telemetry.
- [ ] Complete isolated end-to-end tests against a non-production worker environment, including concurrent start, pause during an active lease and expired-run recovery.
- [ ] Do not activate provider delivery until a provider, data-protection review, consent flow, operational monitoring and user approval are complete.

### S94 verification and safety
- The dashboard reads aggregate operational telemetry and the latest 20 run/control events; it does not query recipient contact details, message bodies or delivery destinations.
- Mutating actions re-verify the signed-in user's active platform appointment server-side and invoke service-role-only RPCs from the server. Browser forms carry only the requested action and bounded configuration values.
- No user, authority, membership, appointment, notification, consent, outbox or delivery-attempt data was created or modified for testing.
- No email/SMS was sent. No worker or control secret was created. No Vercel deployment was triggered.


### S95 — Notification worker end-to-end operational verification and quality gate (1 January 2027)

#### Implemented and verified
- [x] Re-read the S91–S94 worker implementation, scheduling workflow, platform dashboard, server actions, database migrations and existing tests against the current `main` branch.
- [x] Added six additional automated contract tests for the worker HTTP boundary, non-cacheable responses, database concurrency/cooldown gate, idempotent run finalisation, zero provider submissions, dormant scheduler fail-closed behaviour, machine/human audit attribution and platform-admin verification ordering.
- [x] Confirmed the latest pre-S95 CI run on commit `0bc442a9db59933f4a0d81b491c6cf3f143c40de` passed ESLint, notification-worker tests, TypeScript and production build.
- [x] Confirmed the hosted worker control singleton remains `enabled=false`, `paused=true`, batch size 10, minimum interval 900 seconds, with no active run.
- [x] Confirmed hosted worker operational records: 0 runs, 0 control audit events, 0 delivery outbox rows and 0 delivery attempts.
- [x] Confirmed all four operational RPCs are SECURITY DEFINER with an empty search_path; anon/authenticated cannot execute them and service_role can.
- [x] Executed a negative database test proving a platform-admin control change without a user identity is rejected. The control state remained disabled/paused and the audit-event count remained zero.
- [x] Confirmed the GitHub Actions schedule remains dormant unless both repository secrets exist; missing secrets cause a safe no-op. Workflow concurrency prevents overlapping scheduled workflow runs.
- [x] Confirmed the notification worker remains dry-run only and reports zero provider submissions and zero messages sent.

#### S95 files
- `tests/notification-worker.test.mjs` — six additional operational/security contract tests.
- `MAKGOTLA-SYSTEM-REFERENCE.md` — this implementation and verification record.

#### S95 not yet verified / outstanding
- [ ] Sign in through a real browser as an existing platform administrator and exercise dashboard controls; confirm authority-admin and governance-official accounts are denied. Automated source-contract tests are not a substitute for live role testing.
- [ ] Invoke the protected worker route in a controlled deployed environment with authorised secrets; verify expected HTTP 401/400/503/200 responses and run history.
- [ ] Exercise true concurrent invocations, active-run lease expiry, stale completion and recovery using isolated non-production records. No live synthetic records were created for this milestone.
- [ ] Confirm the scheduler's GitHub Actions secret configuration and scheduled invocation. The schedule is committed but intentionally dormant.
- [ ] Configure operational alerts, log/metrics retention, incident ownership and a documented rollback procedure.
- [ ] Complete a project-wide security review of the existing authenticated SECURITY DEFINER functions before production acceptance. The current Supabase security advisor reports 90 such functions as warnings; each function must be reviewed against its caller, authorisation checks and intended exposure before any targeted permission change. Do not bulk-revoke without review.
- [ ] Enable Supabase leaked-password protection after reviewing the Auth settings and impact on sign-in/password changes.
- [ ] Resolve the 16 informational RLS-enabled/no-policy findings by confirming each table is intentionally service-role-only or adding narrowly scoped policies where user access is required. Do not add blanket policies.
- [ ] Continue full product acceptance across community, governance administration, family/succession, land/PTO, meetings, resolutions, documents, reporting, accessibility and responsive layouts.

#### S95 verification and safety
- The negative database test deliberately supplied a null platform actor; the function rejected it before changing the control row or inserting an audit event.
- No worker enable/resume action was performed. No scheduler secrets, worker secrets, provider credentials or Vercel environment variables were created.
- No email or SMS was sent. No authority, user, appointment, membership, consent, contact, notification, case, assignment, outbox, attempt or Bafokeng/demo record was created or changed.
- No Vercel deployment was triggered.
- Supabase security advisor snapshot: 90 authenticated-executable SECURITY DEFINER function warnings, one leaked-password-protection warning and 16 informational RLS-enabled/no-policy findings. These are project-wide findings and are not claimed as fixed by S95.

#### S95 acceptance status
- [x] Static and database contract verification completed.
- [ ] Live browser role acceptance completed.
- [ ] Deployed worker and scheduler acceptance completed.
- [ ] Project-wide security review completed.
- [ ] Notification provider delivery approved and implemented (intentionally not part of this milestone).


---

## S96 — Remove direct client execution from trigger-only database functions (1 January 2027)

### Implemented
- [x] Reviewed the 90 Supabase-advisor SECURITY DEFINER warnings as a set, then inspected candidate function definitions and PostgreSQL trigger dependencies rather than applying blanket permission changes.
- [x] Confirmed three functions are trigger-only PostgreSQL functions and are not application RPCs:
  - `makgotla.guard_appeal_adjudication_conflicts()` — trigger on `succession_appeal_hearings`.
  - `makgotla.notify_succession_event()` — triggers on `land_succession_hearing_participants`, `land_succession_hearings` and `land_succession_participants`.
  - `makgotla.require_appeal_hearing_review()` — trigger on `succession_decision_appeals`.
- [x] Added a targeted migration revoking EXECUTE from PUBLIC, anon and authenticated for those three functions only. PostgreSQL continues to invoke trigger functions through their attached triggers.
- [x] Added an automated migration contract test to prevent accidental re-exposure.

### S96 files and database changes
- `supabase/migrations/20270101224000_revoke_trigger_function_client_execute.sql`
- `tests/notification-worker.test.mjs`
- Three function ACLs changed; no tables, rows, trigger definitions, function bodies or application workflows changed.

### S96 verification and safety
- Before change, all three functions had authenticated EXECUTE and each was attached to the expected enabled PostgreSQL trigger(s); anon EXECUTE was already false.
- The migration only revokes direct function execution from client roles. It does not drop, disable or replace any trigger.
- No user, authority, family, succession, appeal, meeting, case, notification, consent, outbox, attempt or Bafokeng/demo data was modified.
- No notification provider was activated and no Vercel deployment was triggered.

### S96 remaining security review
- [ ] Review the remaining authenticated-executable SECURITY DEFINER functions individually. Many have internal checks such as `private.has_authority_admin_access`, `private.is_verified_person` or `auth.uid()`; these must be assessed from their complete definitions and call paths before changing grants.
- [ ] Review helper functions and SECURITY DEFINER functions used by triggers separately from user-facing RPCs.
- [ ] Re-run Supabase security advisors after migration and record the reduced warning count.
- [ ] Complete role-based negative tests for authority boundaries and person/account ownership.



### S96 CI correction
- The first S96 CI attempt passed ESLint but exposed an over-escaped regular expression in the new test assertion; the SQL migration itself applied successfully.
- The test was corrected to assert the exact literal SQL statement. This changes test matching only, not the database migration or runtime behaviour.
- The migration was independently verified in the hosted database: authenticated and anon EXECUTE are false for all three functions; service_role EXECUTE remains true; all five attached triggers remain enabled.
- Supabase advisor warning count reduced from 90 to 87 after the targeted revocations. The remaining 87 warnings remain under review.


---

## S97 — Existing-platform security and product-continuity audit (1 January 2027)

### Scope and preservation
- [x] Confirmed the audit started from the existing main branch at 3816fe720a3ed53bac1c2cb03856f7eee35f9776; no application reset, replacement, branch migration or database rebuild was performed.
- [x] Reviewed the existing official application route inventory. The current application already contains substantial feature areas including announcements, appointments, cases, compliance, councils, documents, family, governance, guardians, households, intake, land, leadership, Losika, meetings, notifications, oversight, people and platform administration.
- [x] Preserved the existing product and data model. This milestone is an audit and documentation checkpoint, not a rewrite.

### Hosted Supabase security findings
- [x] Re-ran the hosted Supabase security advisor after S96. Current snapshot: 87 authenticated-executable SECURITY DEFINER warnings, 16 informational RLS-enabled/no-policy findings and one leaked-password-protection warning.
- [x] Queried all 87 warned SECURITY DEFINER functions: all 87 have an explicitly configured search_path; none grants EXECUTE to anon. The advisor warning is about authenticated-role execution and is not, by itself, proof of an exploitable vulnerability.
- [x] Inspected representative user-facing RPC definitions, including case escalation updates, announcement publication, official notification consent and notification read actions. The inspected functions use auth.uid() and/or authority membership/admin checks, recipient ownership checks, input validation and/or optimistic concurrency where relevant.
- [x] Confirmed all 16 RLS-enabled/no-policy tables are inaccessible to anon and authenticated for SELECT/INSERT/UPDATE/DELETE, while service_role retains table access. They are intentionally service-role-only at present; no blanket policies were added.
- [x] Confirmed the 16 tables include sensitive appeal evidence/reviewer/witness records, internal case assignment records, notification delivery/worker operations and platform administrator records. Their current service-role-only posture is preserved.
- [x] No broad function permission revocations were made. The remaining 87 functions include application RPCs and RLS/helper functions; changing their grants without reviewing every caller and policy dependency could break existing workflows or security boundaries.

### Outstanding security work
- [ ] Complete a function-by-function review of all 87 authenticated-executable SECURITY DEFINER functions, including every caller, RLS policy dependency, authority boundary, person/account ownership rule and mutation path. Record and remediate only confirmed issues.
- [ ] Enable leaked-password protection in Supabase Auth after reviewing the Auth configuration and user impact. It remains outstanding; no unsupported configuration change was attempted.
- [ ] Continue reviewing storage, file-upload/download authorisation, session handling, role separation and cross-authority access through negative tests.
- [ ] Run live browser acceptance using the existing platform administrator, authority administrator, governance official and community test accounts. Static tests and database catalog inspection do not replace this.
- [ ] Confirm production environment variables, domain, Vercel deployment status and deployment logs before publishing a demo link. No deployment was triggered by S97.

### Product delivery direction agreed for the next milestones
- [x] Preserve and extend the existing Makgotla application; do not start from scratch.
- [x] Adopt an implementation-first completion approach: make every existing and planned module discoverable, navigable and coherent, then complete its real workflows incrementally.
- [x] Production-quality acceptance means persistent data, server-side validation, authority and role scoping, audit history for material actions, useful empty/error/loading states, responsive layouts and automated tests.
- [x] Clearly distinguish operational functionality from integrations that require external credentials or services. Do not simulate successful email/SMS delivery, payments, identity verification or other external transactions.
- [ ] Complete a route-by-route feature inventory against the full system reference, marking each feature as implemented and tested, implemented but not fully verified, scaffolded, or outstanding.
- [ ] Prioritise completion of existing modules and cross-module workflows over cosmetic redesign or duplicate implementations.
- [ ] Complete live role-based acceptance and a hosted demo readiness check before sharing the Vercel URL.

### S97 verification and safety
- Hosted database inspection was read-only. No rows, users, authorities, memberships, appointments, cases, family records, land records, notifications or Bafokeng/demo data were created, modified or deleted.
- No RLS policies were added and no function grants were changed in S97.
- No worker was activated; no email or SMS was sent; no external provider was configured.
- No Vercel deployment was triggered.
- The latest confirmed CI and Pages workflows before this audit both passed on S96 commit 3816fe720a3ed53bac1c2cb03856f7eee35f9776. S97 changes only this reference document and still require CI verification.


---

## S98 — Existing route inventory and module completion baseline (1 January 2027)

### Inventory method and limits
- [x] Inspected the current Git tree on main at 3758f2dc258b52784e4f19e02400a7a9e4e87d1e; the inventory below is based on actual tracked Next.js page files, not proposed or imagined modules.
- [x] Counted 91 existing page routes under the official and community portal route trees: 70 official pages and 21 community pages. The earlier broad application count of 101 also included authentication and other public routes.
- [x] Grouped the existing routes by module and recorded the current application structure below.
- [ ] This route inventory is not a substitute for end-to-end functional acceptance. A page can exist while an action, integration, role boundary, or edge case remains incomplete.
- [ ] Review every route's server component, actions, data access, RPCs, policies, validation and test coverage before assigning a production-ready status.

### Existing official portal routes
| Module | Existing page routes | Current scope evidenced by route structure |
|---|---:|---|
| Announcements | 1 | Official announcement management |
| Appointments | 1 | Official appointment administration |
| Cases and casework | 3 | Case register, assigned cases and official work |
| Compliance | 2 | Document compliance and publication snapshots |
| Councils and governance structures | 1 | Council administration |
| Documents | 3 | Document library, document detail and acknowledgements |
| Family | 1 | Family administration |
| Guardians | 1 | Guardian administration |
| Households | 1 | Household administration |
| Intake and registrations | 2 | Intake and registration processing |
| Land and succession | 19 | Land administration, applications, decisions, successor participation/readiness, family register/objections, appeals, hearings, reviewers, witnesses, appeal notices, publication, execution, implementation, reconciliation and timeline |
| Leadership | 1 | Leadership register/administration |
| Losika | 2 | Losika and Losika governance |
| Meetings and packs | 16 | Meetings, agenda, attendance, invitations, minutes, packs, distribution, follow-up, escalation cases, workload and reports |
| Notifications | 3 | Governance notifications, official notification centre and preferences |
| Oversight | 1 | Oversight workspace |
| People | 1 | People administration |
| Platform notification operations | 1 | Notification worker operations dashboard |
| Resolutions | 1 | Resolution administration |
| Reviews | 1 | Review workspace |
| Proof of residence | 1 | Official service processing |
| Workforce | 7 | Workforce, attendance, calendar, leave, lifecycle, timesheets and notifications |

### Existing community portal routes
| Module | Existing page routes | Current scope evidenced by route structure |
|---|---:|---|
| Announcements | 1 | Published community announcements and read status |
| Applications | 1 | Community application tracking |
| Calendar and meeting packs | 2 | Community calendar and individual pack access |
| Documents | 1 | Community documents |
| Family | 1 | Family information |
| Library | 2 | Published library and acknowledgement |
| Notifications | 2 | Community notifications and preferences |
| Services | 7 | Service centre, land, proof of residence, family participation, succession inbox/appeals and appeal witnesses |
| Workforce | 4 | Workforce, approvals, calendar and leave |

### Existing authentication and public entry routes
- Community and official login, registration, password recovery and reset routes.
- Public appeal-decision and family/successor invitation entry routes.
- Existing role separation and official appointment verification remain part of the current architecture; this milestone did not replace authentication.

### Explicitly identified community-service gaps
The current community service-centre page explicitly identifies these as not yet available online:
- [ ] Finance and payments.
- [ ] Livestock services.
- [ ] Initiation services.
- [ ] Burial and graveyard services.
- [ ] General Lekgotla cases.
- [ ] Other authority-configurable community services.

These are genuine product gaps, not routes to be relabelled as complete. They need service definitions, authority-configurable eligibility and forms, secure submissions, staff work queues, status tracking, decisions, audit events and resident notifications. Payment processing must not be represented as live until a provider and reconciliation process are configured.

### Production acceptance standard for each existing module
A module is not marked production-ready merely because its route renders. Each feature must satisfy all applicable checks:
- [ ] Authenticated access and explicit role/permission checks on the server for every read and mutation.
- [ ] Authority scoping enforced in database queries/RPCs and RLS; no cross-authority leakage.
- [ ] Real persistence with constraints, transaction boundaries and safe concurrency for material changes.
- [ ] Server-side input validation, bounded queries and safe handling of malformed or stale requests.
- [ ] Audit history for material administrative decisions and changes.
- [ ] Loading, empty, validation, success and recoverable error states.
- [ ] Responsive desktop and mobile experience with accessible labels and keyboard operation.
- [ ] Automated tests for normal, invalid, unauthorised, cross-authority and concurrency cases as appropriate.
- [ ] Browser acceptance with the relevant existing test role and a review of the persisted result.
- [ ] External integrations clearly marked unavailable until configured and verified.

### Completion sequence
1. [ ] Core platform and authority configuration: authority records, governance units, configurable roles/permissions, appointments, platform/authority administration.
2. [ ] Community identity and records: registration, identity verification, people, households, guardians, family and memberships.
3. [ ] Governance operations: councils, leadership, meetings, agenda, attendance, minutes, resolutions, documents, announcements and notifications.
4. [ ] Land and succession: applications, PTO/allocation records, transfers, family participation, hearings, appeals, decisions, execution and reconciliation.
5. [ ] Services and case management: proof of residence, general Lekgotla cases, livestock, initiation, burial/graveyard, payments and configurable service catalogue.
6. [ ] Workforce, compliance, oversight, reporting and audit.
7. [ ] Cross-role acceptance, security review, hosted demo readiness and deployment.

### S98 verification and safety
- Route inventory was read-only against the GitHub repository tree. No source files, database records, accounts, memberships, authority data or Bafokeng/demo records were changed by the inventory.
- No migrations, permission changes, external provider calls or Vercel deployments were performed.
- S98 records the baseline and gaps. It does not claim that all listed routes have passed end-to-end testing.

---

## S99 — Core administration: concurrency-safe appointment decisions (1 January 2027)

### Implemented
- [x] Rechecked the S98 GitHub Actions workflows: Makgotla CI and Pages build both completed successfully on commit `57fc587ccb0e61d393f68c16fc823de7f8bee081`.
- [x] Inspected the existing authority-scoped office title and appointment register, server actions, database columns, constraints, indexes and RLS policies. The existing model already enforces authority-scoped appointment/person/office/unit relationships and restricts direct appointment administration to authenticated authority administrators.
- [x] Corrected a concurrency gap in appointment decisions. Previously, an administrator could load an appointment, another administrator could change its status, and the first administrator's later update could overwrite the newer decision.
- [x] Appointment review mutations now use a compare-and-set update: the write must match the appointment's previously read status as well as its ID and authority. A stale decision changes no row and returns a clear refresh-and-review message.
- [x] The mutation checks the returned row before reporting success. Database errors and stale concurrent decisions are handled separately.
- [x] Preserved the existing decision history convention: appointment notes record the action, administrator identity, timestamp and reason. An appointment does not grant application permissions.
- [x] Added automated source-contract tests for administrator gating, allowed state transitions, authority scoping, compare-and-set concurrency, stale result handling and decision history.

### S99 files
- `src/app/official/appointments/actions.ts`
- `src/app/official/appointments/page.tsx`
- `tests/appointments.test.mjs`
- `MAKGOTLA-SYSTEM-REFERENCE.md`

### S99 verification and safety
- The hosted database inspection was read-only. It confirmed the existing appointment table's status/date/verification constraints and its authority-admin SELECT/INSERT/UPDATE RLS policies.
- No database migration was required. No appointment, office title, person, authority, membership, user or Bafokeng/demo record was created, modified or deleted.
- No permission policy, role assignment, appointment state or production setting was changed in Supabase.
- No notification provider was activated and no email or SMS was sent.
- No Vercel deployment was triggered.

### S99 outstanding
- [x] Run the new automated tests and full Makgotla CI on the corrected S99 commit; CI run `53201792647` passed all 27 tests, ESLint, TypeScript and production build.
- [ ] Complete real-browser acceptance with the existing authority-admin test account, including two-admin concurrent review and persisted history.
- [ ] Review the wider platform-admin/authority-admin/governance-official role and permission configuration paths; this milestone does not claim that configurable RBAC or all authority administration is complete.
- [ ] Continue the core administration route-by-route review for governance-unit lifecycle, authority settings, role/permission templates, official access and cross-authority negative tests.
- [ ] Complete the remaining S98 production acceptance checks before marking the core administration phase complete.

### S99 CI correction
- [x] The first S99 CI run confirmed ESLint passed but exposed one false-negative in the new history-format test: its regular expression expected a different JavaScript string representation than the source uses.
- [x] Corrected the test to assert the decision-history components without depending on the exact concatenation syntax.
- [x] Reran the complete CI pipeline after correcting the test assertion; the corrected run passed.

- [x] Follow-up correction: the first test adjustment still over-escaped a regular expression. Replaced it with exact source-fragment assertions, avoiding regex escaping ambiguity. The application implementation remains unchanged.
- [x] Confirmed all tests, type-check and production build on the successful S99 CI run.

---

## S100 — Authority-specific governance structure administration (1 January 2027)

### Implemented
- [x] Added an authority-administrator-only Governance Structure workspace at `/official/structure` and linked it from the existing official workspace navigation.
- [x] Added authority-specific governance unit type management: create and update display labels, plural labels, descriptions, ordering, nesting capability and active state.
- [x] Added governance unit creation using existing unit types, with optional parent/child placement and optional reference codes.
- [x] Server-side validation confirms the selected type is active, the parent belongs to the same authority and is active, and the parent type permits children.
- [x] Added unit name, description and status maintenance. Unit type and parent are intentionally immutable after creation in this first release to preserve existing references and avoid accidental hierarchy rewrites.
- [x] Added compare-and-set status updates to prevent stale concurrent changes.
- [x] Prevented deactivation/archive while active child units or active official memberships remain assigned; administrators must resolve those dependencies first.
- [x] Added additive database audit triggers for governance unit and unit-type inserts/updates, writing actor, action, resource and record snapshot to the existing authority audit register.
- [x] Added database-level delete protection for governance units and unit types; use inactive/archived status rather than deleting historical structure.
- [x] Added automated tests for administrator access, authority scope, parent validation, dependency checks, concurrency protection, audit triggers and navigation.

### S100 files
- `src/app/official/structure/actions.ts`
- `src/app/official/structure/page.tsx`
- `src/app/official/page.tsx`
- `supabase/migrations/20270101241000_governance_structure_admin_audit.sql`
- `tests/governance-structure.test.mjs`
- `MAKGOTLA-SYSTEM-REFERENCE.md`

### S100 verification and safety
- Existing `governance_units`, `governance_unit_types`, `authority_memberships` and audit-event schemas, constraints and RLS policies were inspected read-only before implementation.
- The new workspace uses the existing `makgotla` tables and authenticated authority-admin RLS. It does not add a second organisational hierarchy or hardcode one authority's structure.
- No unit types, units, memberships, authority records, accounts or Bafokeng/demo records were created or modified during implementation.
- The audit/delete-protection migration is additive and contains no data backfill or data deletion. It was applied successfully to the existing Supabase project; read-only verification confirmed both audit triggers, both delete-protection triggers, empty function search paths and no direct anon/authenticated EXECUTE privileges. No controlled test records were inserted.
- No Vercel deployment was triggered.

### S100 outstanding
- [x] Apply the additive migration and verify trigger registration, function search paths and execute privileges. [ ] Exercise actual trigger writes with a disposable, isolated test authority/fixture before production acceptance; no Bafokeng/demo records were touched.
- [x] S100 CI run `53202761142` passed ESLint, all 35 automated tests, TypeScript and the production build; GitHub Pages run `53202759944` also passed on commit `e0332b742f7b0696e3d7c2bd45202491b0c0e9d5`.
- [ ] Complete browser acceptance with the existing authority-admin test account.
- [ ] Add governance-unit transfer/reparenting only with explicit descendant-cycle and active-membership safeguards.
- [ ] Continue configurable role/permission management and platform administrator workflows; these are not implemented by this milestone.
- [ ] Complete cross-authority negative tests and the wider S98 acceptance checklist before declaring core administration complete.

### S100 hardening follow-up
- [x] Prevent changing a unit type to disallow children while active child units still depend on that type.
- [x] Unit-type updates verify the authority-scoped record exists and confirm a returned row before reporting success.
- [x] Removed a duplicate form field that could cause the original unit-type active state to override the administrator's selection.
- [x] Simplified the audit trigger return value and corrected lint/test issues identified by the first CI run.

- [x] TypeScript identified nullable Supabase lookup results after the server-side fail-closed guards; added explicit non-null assertions only at the already-guarded access points. No runtime behaviour or data scope changed.

- [x] Reactivating an inactive child unit now revalidates its current parent and parent-type nesting rule, preventing an archived/inactive parent or disabled nesting type from being bypassed.

### S100 migration and CI record
- Supabase migration applied: `20270101241000_governance_structure_admin_audit`.
- Verification confirmed `governance_units_audit`, `governance_unit_types_audit`, `governance_units_no_delete` and `governance_unit_types_no_delete` are installed.
- Both trigger functions have an empty search path and no direct EXECUTE privilege for `anon` or `authenticated`.
- S100 CI: run `53202761142`, 35/35 tests passed, ESLint passed, TypeScript passed, production build passed.
- Pages workflow: run `53202759944`, success.
- Source commit: `e0332b742f7b0696e3d7c2bd45202491b0c0e9d5`.
- No Vercel deployment was triggered. No live authority or demo data was modified.

---

## S101 — Authority official access and membership lifecycle (1 January 2027)

### Implemented
- [x] Added an authority-administrator-only Official Access workspace at `/official/access`.
- [x] Lists only memberships belonging to the authenticated administrator's authority, with account profile name/username, role, unit scope, status and access term.
- [x] Added account lookup by exact username using the server-only admin client, restricted to an existing account that already has a verified email. No user account is created and no invitation email is sent.
- [x] Added creation of active authority memberships for the two role types currently recognised by the authentication layer: `authority_admin` (whole-authority scope) and `governance_official` (active governance-unit scope).
- [x] Added management of role title, unit assignment, membership status and start/end dates.
- [x] Mutations use the authenticated Supabase client and existing authority-admin RLS; privileged account lookup is limited to the exact username supplied or the user IDs already present in the authority-scoped membership list.
- [x] Added compare-and-set updates to prevent stale membership changes.
- [x] Prevented administrators from locking themselves out through this screen and prevented downgrading/suspending the last effective active authority administrator.
- [x] Added an additive audit trigger for membership insert/update and database-level delete protection; suspend/revoke rather than deleting the historical membership.
- [x] Added automated tests for access control, existing verified accounts, role/scope constraints, authority scoping, concurrency, self-lockout, last-admin protection, audit and navigation.

### S101 files
- `src/app/official/access/actions.ts`
- `src/app/official/access/page.tsx`
- `src/app/official/page.tsx`
- `supabase/migrations/20270101242000_authority_membership_admin_audit.sql`
- `tests/official-access.test.mjs`
- `MAKGOTLA-SYSTEM-REFERENCE.md`

### S101 boundaries and outstanding work
- This milestone manages only the two official role codes currently supported by `verifyOfficialAccess()`. It does not claim configurable custom role permissions are implemented.
- Account invitations, new account creation, email delivery, platform administrator permission assignment and custom authority permission sets remain outside this screen.
- [x] Apply the additive membership audit/delete-protection migration and verify both triggers, empty function search paths and no direct anon/authenticated EXECUTE privileges.
- [x] Final S101 CI run `53204412395` passed ESLint, all 43 automated tests, TypeScript and production build; Pages run `53204411016` also passed.
- [ ] Complete browser acceptance with the existing authority-admin test account and a controlled existing verified account.
- [ ] Complete cross-authority negative tests, including a user ID belonging only to another authority.
- [ ] Design and implement a separately governed configurable authority permission catalogue and role-to-permission model before adding custom role codes to the authentication layer.

### S101 hardening follow-up
- [x] Self-lockout and last-administrator safeguards account for future start dates and already-expired end dates, not only membership status and role.
- [x] Existing legacy role codes remain visible for audit review but are read-only in this screen; the form does not silently coerce them into one of the two supported roles.
- [x] Added explicit null-safe access for the server-only account lookup after its fail-closed existence checks.

### S101 migration and CI record
- Supabase migration applied: `20270101242000_authority_membership_admin_audit`.
- Read-only verification confirmed `authority_memberships_audit` and `authority_memberships_no_delete` triggers are installed.
- Both private trigger functions have an empty search path and no direct EXECUTE privilege for `anon` or `authenticated`.
- CI run `53204074605`: 43/43 tests passed, ESLint passed, TypeScript passed and production build passed.
- Pages workflow `53204072973`: success.
- Final S101 source commit: `07d051ad05e500a6fd15638b22440e392f640e87`.
- No new account or official membership was created. No existing membership, authority record or Bafokeng/demo record was changed during implementation or migration.
- No Vercel deployment was triggered.

- [x] Last-administrator protection now also checks coverage through future access start/end boundaries. An active administrator cannot schedule the end of their term unless another currently active administrator remains effective through the handover boundary.

- [x] Final S101 handover safeguard verified by CI: if an active authority administrator's access is scheduled to end or become effective later, another administrator must already be active and remain effective through the handover boundary.
