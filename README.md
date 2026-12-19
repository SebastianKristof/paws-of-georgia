# Paws of Georgia

Emergency dog rescue fundraising **concept preview**. All activity data, identities and dog profiles are illustrative. No money is accepted, no credentials are collected and no real adoption inquiry is sent.

## Pages

| Route | Access |
| --- | --- |
| / | Public emergency campaign |
| /give | Public funding catalog with per-unit costs and basket |
| /dogs, /dogs/:dog | Public dog directory and individual timeline; signed-in sponsors can view supporter updates |
| /fundraise | Public ambassador link generator |
| /hall-of-fame | Public volunteer, donor and ambassador recognition |
| /transparency | Public price references and reporting model |
| /members | Simulated sign-in and account switching |
| /members/impact | Donor's own allocations and sponsored dog updates |
| /members/caregiver | Caregiver/coordinator update studio |

### Try the workflow

1. Sign in as **Alex (donor)**; review existing allocations for Luna or simulate another pledge from the basket.
2. Switch to **Nino (caregiver)**; add a photo, note, milestone or request, and choose public or supporter-only visibility.
3. Switch to **Mariam (coordinator)**; link expense evidence to a funded item, record the actual amount, then verify the outcome.
4. Return to Alex and see the evidence, allocated/spent balance and timeline. Guests cannot enter member screens through the demo navigation. A donor who has not sponsored a dog cannot open its supporter view.

## Structure and production migration

- `index.html`: shared shell and page sections, routed by URL.
- `assets/styles.css`: shared design and responsive page layout.
- `assets/demo-data.js`: replaceable example needs, dogs, allocations and timeline events.
- `assets/demo-store.js`: local storage adapter and simulated account service.
- `assets/catalog.js`: fundraising catalog, basket dialog, hall of fame, ambassador interactions.
- `assets/impact.js`: allocation tracking, dog timelines, caregiver editor and transitions.
- `assets/router.js`: navigation and explicit member access policy.
- `vercel.json`: direct-link routing for static deployment.

Run on Vercel, or serve the repository with a static HTTP server that falls back to index.html for app routes. For local development, `npx vercel dev` uses the deployment routing configuration.

The demo stores changes in this browser only. Role switching and privacy are **UI simulations**, not a security boundary. All fixtures can be inspected in client code, and photos are compressed and written to local storage; nothing syncs between users. Do not enter sensitive or real personal information.

For production, replace the demo account and persistence adapters with authenticated APIs. Enforce donor ownership, dog assignment, caregiver/coordinator roles, and record-level visibility server-side; keep audit history and immutable payment/expense references. Store images in private object storage with server-authorized access and explicit publication consent; use the actual payment provider's verified webhook events to create allocations. The current screen and domain modules can remain separate while those service calls replace the demo implementation.

Before accepting donations: verify local costs and needs, establish a recipient/fiscal sponsor and accounting/payout/refund procedures, confirm per-destination adoption/export/import requirements, and replace illustrative data. Remove noindex only when approved to launch.
