# Development instructions

Read README.md, CONTRIBUTING.md, SECURITY.md and docs/stage-1-system-design.md before changing the project.

- This is a public synthetic-data demo, not production. Never use real personal data, secrets, credentials, payment accounts or production services.
- Run the local demo with `node scripts/serve-demo.cjs`. Run `node scripts/check-demo.cjs`, `node tests/demo-smoke.cjs` and `node tests/server-smoke.cjs` after edits.
- Preserve modular roles and route behavior; simulated UI gates are never sufficient for real authorization.
- Maintain explicit ownership, visibility and financial data boundaries. Propose and get maintainer review for changes to identity, payment, real data storage, schema, CI/CD or privileged infrastructure.
- Make focused changes on a branch, not directly on protected main. Do not deploy or merge without maintainer authorization. Never run untrusted fork code with credentials.
- License is undecided; confirm contribution terms with maintainer before submitting outside code.
