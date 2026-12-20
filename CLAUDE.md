# Paws of Georgia — Claude guide

Read [AGENTS.md](AGENTS.md) for shared agent instructions, repository map, local test commands and contribution boundaries.

The current platform is a credential-free static demo. `index.html` and `assets/styles.css` define the interface; `assets/router.js` handles routes, `assets/demo-store.js` and `assets/demo-data.js` simulate accounts/data, `assets/catalog.js` handles fundraising, `assets/impact.js` handles donation tracking and dog/caregiver timelines, and `assets/badges.js` handles achievements and social export. `scripts/` and `tests/` provide local development and tests.

Key documentation:
- [README](README.md) — run the demo.
- [Stage 1 system design](docs/stage-1-system-design.md) — planned architecture, domain model and workflows.
- [Starter tasks](docs/starter-tasks.md) — scoped implementation work.
- [CONTRIBUTING](CONTRIBUTING.md), [SECURITY](SECURITY.md), [maintainer setup](docs/maintainer-setup.md) — safe development and review.

Start with `node scripts/serve-demo.cjs`. Run the test commands in AGENTS.md before opening a PR. Use only synthetic data and isolated development environments; do not treat demo client-side role checks as real security, use production credentials, or merge/deploy without maintainer authorization.
