# Paws of Georgia — agent guide

This is a static, synthetic-data demo of a dog rescue and fundraising platform. Stage 1 is a proposed modular application, not implemented production infrastructure.

## Repository map

- `index.html` — shared page shell; `assets/styles.css` — responsive UI.
- `assets/router.js` — public/member routes and simulated role gates.
- `assets/demo-store.js`, `assets/demo-data.js` — local persistence, demo accounts and fixtures.
- `assets/i18n.js` — language switcher and `tr()`; `assets/lang-ka.js`, `assets/lang-ru.js` — Georgian and Russian text (every new visible string needs both).
- `assets/catalog.js` — funding catalog and recognition; `assets/impact.js` — donations, dog timelines and caregiver updates.
- `assets/badges.js` — derived demo achievements, social links and PNG export.
- `scripts/`, `tests/` — local server and regression checks; `vercel.json` — deployment routes.

## Start here

- [README](README.md): setup and demo walkthrough.
- [Stage 1 design](docs/stage-1-system-design.md): architecture, data model, workflows and security boundaries.
- [Starter tasks](docs/starter-tasks.md): work packages.
- [Contributing](CONTRIBUTING.md) and [Security](SECURITY.md): contribution rules.
- [Maintainer setup](docs/maintainer-setup.md): CI, repository and deployment controls.

Run `node scripts/serve-demo.cjs` (Node 20+, no dependencies). Before submitting changes, run `node scripts/check-demo.cjs`, `node tests/demo-smoke.cjs` and `node tests/server-smoke.cjs`.

Use synthetic data only. Never commit secrets or use production services. Keep changes focused and modular; get maintainer review for authorization, payments, storage, schema, dependencies and CI/deployment. Work in a branch/fork, not main. Do not merge or deploy without authorization. License remains undecided; agree contribution terms first.
