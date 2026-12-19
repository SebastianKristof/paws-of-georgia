# Stage 1 contributor work packages

The current demo is a static prototype. Work against synthetic data, not a live service. Discuss approach in an issue before starting a major change; see [CONTRIBUTING](../CONTRIBUTING.md).

## Good first issues (independent, low-risk)

- **Mobile caregiver UX:** improve keyboard/camera accessibility, clear progress/error feedback, accessible visibility control; preserve the current demo role flow.
- **Dog directory:** filtering and accessible navigation by care/adoption state; use fixtures only.
- **Timeline presentation:** accessible chronological view, photo thumbnails and empty states; no expansion of access permissions.
- **Catalog:** accessible unit and quantity controls with deterministic cost calculations; keep all output clearly illustrative.
- **Localization groundwork:** extract interface strings, prepare English/Georgian/Russian translation workflow; no real person data.
- **Tests:** add regression tests for route navigation, role switching, unauthorized donor visibility, amount calculations, and photo errors.
- **Documentation:** improve local setup and contributor accessibility; document platform limitations.

Each item should include focused tests, screenshots if applicable, and no new runtime secrets.

## Design-first work packages (maintainer approval before implementation)

| Module | Deliverable | Acceptance criteria |
| --- | --- | --- |
| Identity/access | Role and assignment model, policies | Negative access tests for anonymous, unrelated donor, unassigned staff; no client-trusted authorization |
| Dog/care | Database schema and API contract | Validated state transitions, visibility and author tracking |
| Media | Upload contract and local test adapter | Size/type checks, metadata stripping, private access tests, no production bucket |
| Funding | Allocation schema and service contract | Integer money, transaction and idempotency tests, no over-allocation |
| Reporting | Donor and public projection queries | Own-record checks, redacted public aggregates, no private data leakage |
| Payments | Sandbox integration proposal | Verified webhooks, retries, deduplication, refunds, no live credentials |
| Adoption | Application model and public form | Private applicant data, authorized coordinator review, retention policy |

API/schema contracts must be agreed before parallel backend work. Payment and authorization implementation require maintainer review and the production readiness gates in [system design](stage-1-system-design.md). External developers do not need deployment access.
