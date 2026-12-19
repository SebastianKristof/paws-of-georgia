# Maintainer setup: accepting external contributions

**Policy and checklists are versioned here. GitHub/Vercel account settings must be configured and independently verified; CODEOWNERS is not enforcement by itself.** Do not invite outside developers as repository writers or Vercel team members by default. The public repo supports fork-based proposals without those privileges.

## GitHub repository settings

Apply to `main`, after the Demo CI job has run at least once:

- [ ] Create an active branch ruleset (or branch protection rule) requiring pull requests, at least one approving review, code-owner review, resolved conversations and the required `Demo checks` status check.
- [ ] Dismiss stale approvals when code changes; require review of latest changes. Prevent force pushes and branch deletion. Keep bypass users/groups minimal and documented.
- [ ] Restrict direct pushes/merges to trusted maintainers as supported; do not let outside contributors self-approve or bypass checks. Arrange a second trusted reviewer when the owner submits changes; avoid adding broad bypass just to get around a review.
- [ ] Set Actions workflow permissions to read-only. Disable approval of PRs by Actions; require approval for workflows from all outside contributors; do not enable sending write tokens or secrets to fork PRs. Use hosted ephemeral runners, never internal/self-hosted runners for fork code.
- [ ] Enable secret scanning/push protection and private vulnerability reporting when available. Review repository access and connected apps; remove stale collaborators and tokens.
- [ ] Agree license/contribution terms before accepting substantial outside code; license currently undecided.

The checked-in workflow uses `pull_request`, not `pull_request_target`, a read-only repository token, SHA-pinned checkout and no repository secrets, persistent credentials, deployment, or cloud service calls. Review its changes before approving a fork job. Do not add privileged jobs that execute fork commits or artifacts. Do not consider a green check a substitute for code review.

## Vercel project settings

- [ ] Keep existing deployment access protections in place. Confirm production branch = `main`.
- [ ] Confirm Git Fork Protection is enabled; reject unreviewed fork deployments and avoid giving outside developers Vercel project/team access. Do not enable automatic team enrollment.
- [ ] Use isolated preview/test projects with **only synthetic data**, sandbox-only credentials and least-privilege service access. Production database and payment credentials must never be in preview or fork environments. Restrict preview network access and cross-project identities; review OIDC scopes too.
- [ ] Ensure production environment variables are server-only and not exposed through client bundles; audit deployment configuration. Production deployment should follow reviewed merge, not external webhook or CI deployment.
- [ ] Inspect preview/build logs without disclosing secrets; never disable deployment protection to simplify contributor testing.

## Merge checklist

1. Confirm issue/scope and contributor rights.
2. Inspect diff, including workflow/deployment files, dependencies, build/test scripts and unexpected binaries. For untrusted changes, do not run them on a machine with real credentials.
3. Verify required CI against the exact reviewed commit. Manually review permission changes and data handling, run relevant negative tests and preview against synthetic data.
4. Review as code owner and merge via protected main. Confirm Vercel production deployment and be ready to roll back if needed.
5. Record any security exceptions and expiry; no live data or live payments until readiness review is approved.

References: [GitHub branch rules](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets), [GitHub workflow trust boundaries](https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target), [Vercel Git Fork Protection](https://vercel.com/docs/project-configuration/security-settings).
