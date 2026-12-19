# Security policy

## Scope

The public static demo uses fictional data and browser-local role simulation. It is not safe for real donations or sensitive uploads. The Stage 1 plan describes the future production boundary; current demo data is visible in source/client storage.

## Reporting

Please report suspected vulnerabilities privately using GitHub private vulnerability reporting if enabled, or contact repository owner [SebastianKristof](https://github.com/SebastianKristof) privately to arrange a secure reporting channel. Do not disclose exploit details, private data or credentials in public issues, discussions or pull requests. Avoid testing with real accounts or data, accessing other users' records, or disrupting services. Include a minimal reproducible report using synthetic data, affected code/version and potential impact.

If a secret is exposed, notify the maintainer immediately so it can be revoked or rotated; removing it from a commit alone is not sufficient.

## Trust boundaries

- Public source and fork PRs are untrusted input. No production secrets, real donor data, or private cloud resources in contributor builds, test fixtures or previews.
- A public GitHub issue and PR is not a private communication channel.
- Authentication and authorization must be enforced on the server in production, with explicit ownership/assignment checks.
- Real money state must be confirmed by the provider and reconciled; no payment-provider secrets or full payment details on the client.
- Private media requires explicit access decisions and appropriate metadata redaction.

See [the system design](docs/stage-1-system-design.md) for the production security gates and [the maintainer checklist](docs/maintainer-setup.md) for repository controls.
