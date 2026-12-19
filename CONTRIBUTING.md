# Contributing to Paws of Georgia

Thank you for helping build an emergency dog rescue platform. This repository is a public **demo**, not a production service. Public visibility does not itself grant a license: the project license is undecided. Please raise ideas, bug reports and design suggestions now; agree contribution and reuse terms with the maintainers before submitting or accepting substantial code/assets. Only submit material you have the right to contribute. Do not upload real case material.

## Get started locally

Requirements: Git and Node.js 20 or newer. No database, cloud account, API key, package installation or Vercel access is needed.

1. Discuss the change in a GitHub issue; see [starter work packages](docs/starter-tasks.md).
2. Fork the public repository after agreeing contribution terms.
3. Clone **your fork**, then create a branch (for example, `feat/mobile-caregiver-form`).
4. From the repository directory run:

   ```sh
   node scripts/serve-demo.cjs
   ```

   Open http://127.0.0.1:8000. Use the fictional demo accounts at `/members`. Local changes stay in this browser.
5. Run `node scripts/check-demo.cjs`, `node tests/demo-smoke.cjs` and `node tests/server-smoke.cjs`.
6. Make a small, reviewable PR into `main`. Describe the issue, behavior, test evidence and affected access/data flows. Include synthetic screenshots for UI changes.

## Contribution boundaries

- Work in your fork; no direct pushes to upstream and no production cloud or database access.
- Use only synthetic data. Never commit or paste real donor, volunteer or adopter details, dog locations, receipts, medical documents, tokens, .env files, secrets, or database exports.
- Do not request access to payment accounts, live services or production environments. Test with local fixtures and, when approved, isolated sandbox credentials issued for that environment only.
- Keep the demo runnable without credentials. Do not turn demo identity checks into claims of real security.
- Ask for review before changing authorization, payments, financial rules, storage, schema/migrations, dependencies, CI, or deployment configuration.
- Prefer small modular changes; new dependencies require a rationale, license review and pinned/locked versions. Avoid broad rewrites. Update appropriate docs and add regression tests.
- Do not submit secrets or vulnerabilities to public issues or PRs; see [SECURITY.md](SECURITY.md).

## Review and release workflow

A contributor submits a fork PR. Maintainers inspect changes (including dependency, test, build and workflow files), approve safe CI when needed, review implementation, and merge only when checks pass. Vercel production deploys reviewed `main`; external forks must not receive secrets or publish production releases. A maintainer may approve a separate synthetic-data preview only after review.

| Change | Review expectation |
| --- | --- |
| Docs, styling, ordinary UI | Maintainer review and test evidence |
| Identity, access, storage, payment, financial records, adoption data | Explicit security/data review and negative tests |
| Dependencies, CI and deployment | Explicit maintainer review of supply-chain, permissions and secret exposure |

The intended protections are documented in [maintainer setup](docs/maintainer-setup.md). A repository file or workflow alone does not enforce branch rules; maintainer settings must be enabled before routine external PR merges.
