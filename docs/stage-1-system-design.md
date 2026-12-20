# Stage 1 system design

Status: **proposed implementation plan**. The deployed static demo illustrates these workflows; it does not provide real authentication, authorization, payments, uploads or accounting.

## 1. Objectives

Enable immediate emergency fundraising, easy volunteer reporting, transparent use of donations and basic international adoption inquiries. Optimize for a mobile-first workflow and few operational steps. Start with a modular monolith and managed services, not microservices.

Success measures: time to register a dog or post an update, time from approved need to funding, proportion of allocations with documented expenses, and proportion of completed outcomes with verification.

## 2. Scope and user roles

| Role | Responsibilities |
| --- | --- |
| Visitor | Browse public dogs, funding requests and progress; initiate donation or adoption inquiry |
| Donor | Track their own contributions and allocations; follow sponsored dogs and authorized supporter updates |
| Caregiver | Register assigned dogs; post photos, milestones and funding requests |
| Coordinator | Approve funding requests, reconcile expenses, review evidence and verify outcomes within authorized scope |
| Administrator | Manage account identities, assignments and roles; manage configuration, not automatically view all private evidence |

A user can hold multiple roles. Role alone is insufficient: server-enforced record ownership, dog assignment and visibility are also required. Public recognition is opt-in, with anonymous donations supported.

## 3. Proposed architecture

```mermaid
flowchart TD
  Public[Public website] --> API[Application API]
  Donor[Donor portal] --> API
  Care[Caregiver / coordinator portal] --> API
  API --> Auth[Authentication and authorization]
  API --> Dogs[Dog registry and care events]
  API --> Funding[Funding and allocation ledger]
  API --> Media[Media and evidence]
  API --> Adoption[Adoption inquiries]
  API --> Notify[Notifications and public reports]
  Auth --> DB[(PostgreSQL)]
  Dogs --> DB
  Funding --> DB
  Adoption --> DB
  Media --> Storage[(Private object storage)]
  Provider[External payment provider] -->|Verified webhooks| Funding
  Funding --> Provider
  Notify --> Email[Email service]
```

Proposed stack: Next.js, TypeScript, Vercel, PostgreSQL/Supabase (authentication, database, storage), a verified external payment provider and transactional email. Exact services are decisions for implementation, not requirements for current local development.

Public pages expose deliberately published projections, not unrestricted database rows. Member routes authorize on every server request. The browser receives only authorized data; the UI is not a security boundary.

### Modular responsibilities

- **Identity/access**: accounts, roles, assignments, session verification, record-level authorization.
- **Dog registry/care**: profiles, state transitions, update timeline, consent and publication.
- **Funding/ledger**: approved requests, payment receipt, allocation, actual expense, verification and reconciliation.
- **Media**: upload authorization, validation, metadata removal, private storage and access-controlled delivery.
- **Adoption**: inquiries, coordinator review and minimal necessary applicant data.
- **Notifications/recognition**: donor updates, progress projections, opt-in Hall of Fame.
- **Infrastructure**: environment configuration, migrations, CI/CD and audit events.

The existing demo's assets (demo store, demo authentication, catalog, impact and routing) are a UI reference. Replace the client storage and access simulations with authenticated APIs rather than moving real data into the browser.

## 4. Core data model

| Entity | Key relationships / purpose |
| --- | --- |
| User | Account identity and profile; private by default |
| Role / UserRole | Many-to-many memberships, granted by authorized administrators |
| Dog / DogAssignment | Dog profile, rescue state, assigned caregiver or coordinator |
| CareEvent | Dog or collective need, author, timestamp, visibility, optional funding/expense reference |
| Media | Attachment metadata, storage object key, owner, visibility, consent and moderation state |
| FundingRequest | Dog or collective goal, category, target, quantity, currency, approval state |
| Donation | Provider transaction reference, donor, captured/refunded amount, currency, status |
| Allocation | Donation-to-request relation; amount and state |
| Expense | Recorded actual cost, currency, receipt reference, author, status |
| ExpenseAllocation | Explicit mapping of an expense to one or more allocations (no double counting) |
| AdoptionApplication | Dog, applicant and coordinator-owned application status |
| AuditEvent | Append-only record of actor, action, affected record, timestamp and safe metadata |
| PaymentEvent | Unique provider event ID, processing outcome, reconciliation state |

Use immutable IDs, server-generated timestamps and integer minor units with explicit currency. Currency conversions require a recorded rate and source at the relevant time. Keep an auditable event history; do not overwrite or delete financial history to repair mistakes. Keep public facts and private details separate.

## 5. Main workflows

### Funding and expense reporting

1. Caregiver selects a dog or collective need and submits a funding request using a predefined expense category and estimated cost.
2. Coordinator reviews the request, quantity, price, and scope; approved requests become fundable.
3. Donor chooses individual items, dog sponsorship or pooled funding. The backend validates current availability and creates a hosted checkout.
4. Only a verified payment-provider webhook creates a confirmed donation. Validate event signature, amount, currency and transaction identity; deduplicate provider events and handle retries/out-of-order notifications.
5. Allocate the confirmed funds to approved requests in a transaction. Unallocated balances must be explicitly recorded. Prevent over-allocation on concurrent checkouts.
6. Caregiver supplies progress and receipt evidence. Coordinator records or approves actual expenses, linking each cost to one or more allocations.
7. Coordinator verifies delivery/outcome and donor sees the corresponding history. Track partial spending, unspent balances, refunds, failed payments and reversals separately; a photo alone never establishes that money was spent.
8. Public reports show aggregate amounts and outcomes. Donor view shows their own payments, allocation balances, linked authorized evidence and sponsored dog updates.

Do not store card numbers, accept payment from browser-supplied totals, or mark a pledge as paid before verified confirmation. Establish the named recipient/fiscal sponsor, applicable payment arrangements, refund and payout procedure before enabling real money.

### Dog lifecycle

Rescued -> safe placement -> medically prepared -> adoption-ready -> matched -> travel/relocation -> adopted.

Milestones are explicit dated events, supported by evidence where appropriate; exceptions and corrections must be documented. Do not treat financial completion as proof of medical/adoption readiness. Detailed medical, transport and adopter documents remain private by default.

### Caregiver workflow

- Register a dog with photo, name/temporary ID, location region, immediate status and basic description.
- Post an update: choose a dog, take/upload a photo, write an optional short note, choose visibility and publish.
- Submit new funding requests from predefined categories.
- Photograph a receipt and attach it to the relevant request or expense.
- Support mobile cameras, low bandwidth, compression, clear upload progress and retries. Strip EXIF/location metadata server-side; validate decoded media and limit size/count.
- Default sensitive media to private; require intentional publication. Users must not enter detailed private locations, contact information or unrelated personal data in public updates.

### Visibility model

| Information | Public | Member access |
| --- | --- | --- |
| Approved profile and public updates | Yes | Yes |
| Supporter-only updates | No | Authorized sponsors of the dog and assigned staff |
| Donor payment/allocation details | Aggregate only | Owning donor and authorized finance staff |
| Receipts and private documents | No | Explicit record-level grant after redaction |
| Adoption application/contact details | No | Authorized applicant and coordinator |
| Volunteer addresses, credentials, payment secrets | No | Restricted operational need only; never in source or public logs |

Keep personal donor details separate from shared dog timelines. A donor sponsoring a dog should not see another donor's payment history or raw documents by default. Public recognition requires opt-in.

## 6. Gamification

- Itemized funding progress, funded missions and actual completed outcomes.
- Personal donor impact summaries.
- Volunteer and donor achievements and opt-in recognition.
- Shareable ambassador fundraising campaigns.
- Downloadable social recognition cards (square and story) with an opt-in share action and public dog/campaign links. Derive donor achievements from confirmed, non-refunded allocations and distinguish funding from verified outcomes. Derive volunteer recognition from explicitly public activity; never include private records or donor identity without consent. The demo uses labeled simulated events and browser-generated PNGs. Real social link previews and signed verifiable achievements can be added after the server ledger is available.

Derive achievements from confirmed donations and verified outcomes. No fabricated donations, unverified impact counters or public rankings without consent.

## 7. Implementation priorities

| Sprint / workstream | Deliverable |
| --- | --- |
| 1 – Foundation | Database and migrations, authentication, authorization, dog registry |
| 2 – Care | Mobile updates, media pipeline, timeline and visibility controls |
| 3 – Funding | Requests, provider integration, donation and allocation ledger, reconciliation |
| 4 – Reporting | Donor dashboard, expense verification, notifications and aggregate reports |
| 5 – Engagement | Gamification, public reporting, basic adoption inquiries |

These are dependency-ordered workstreams, not time estimates. See [starter tasks](starter-tasks.md) for parallel contributor work and acceptance criteria.

## 8. Stage 1 non-goals

Native apps, international travel automation, complex adoption matching, multi-organization management, advanced AI, and sophisticated accounting integrations.

## 9. Production readiness gates

Before public collection, verify real local prices, scope and recipient arrangements; establish data retention and consent practices, emergency support and incident ownership. Require a server-side authorization test matrix (anonymous, unrelated donor, sponsor, assigned staff, unassigned staff, admin), transactional and webhook tests, private media tests, backup and restore test, reconciliation and refund test, and an independent review of authentication, payment and access-control changes. Use sandbox payments and synthetic data until the owner explicitly approves launch.

No live donations, real identities, private dog locations, adoption applications or receipts in the current demo.
