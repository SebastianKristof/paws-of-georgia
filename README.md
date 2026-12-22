# Paws of Georgia

Emergency dog rescue fundraising **concept preview**. All activity data, identities and dog profiles are illustrative. No money is accepted, no credentials are collected and no real adoption inquiry is sent.

## Contribute

- [Stage 1 system design](docs/stage-1-system-design.md)
- [Starter work packages](docs/starter-tasks.md)
- [Contributor guide](CONTRIBUTING.md)
- [Security policy](SECURITY.md)
- [Maintainer protection checklist](docs/maintainer-setup.md)

The repository is public; its license is undecided. Please agree contribution terms before submitting or accepting substantial outside code/assets. No real data, credentials or production access are needed to contribute.

## Pages

| Route | Access |
| --- | --- |
| / | Public emergency campaign |
| /give | Public funding catalog with per-unit costs and basket |
| /dogs, /dogs/:dog | Public dog directory (filter with `?status=sponsor`, `foster`, `future` or `adopted`) and individual timeline; signed-in sponsors can view supporter updates |
| /fundraise | Public ambassador link generator |
| /hall-of-fame | Public volunteer, donor and ambassador recognition |
| /transparency | Public price references and reporting model |
| /members | Simulated sign-in and account switching |
| /members/impact | Donor's own allocations and sponsored dog updates |
| /members/badges | Personal demo achievements and social cards (all roles) |
| /members/caregiver | Caregiver/coordinator update studio |

### Try the workflow

1. Sign in as **Alex (donor)**; review existing allocations for Luna or simulate another pledge from the basket.
2. Switch to **Nino (caregiver)**; add a photo, note, milestone or request, and choose public or supporter-only visibility.
3. Switch to **Mariam (coordinator)**; link expense evidence to a funded item, record the actual amount, then verify the outcome.
4. Return to Alex and see the evidence, allocated/spent balance and timeline. Guests cannot enter member screens through the demo navigation. A donor who has not sponsored a dog cannot open its supporter view.

### Social badges

Sign in and open **My badges** from the member bar. Achievements are derived from your simulated allocations and your public demo updates; no actual donation or real outcome is implied. Export a square (1080×1080) or Story (1080×1920) PNG, use the native share sheet for images and links when supported (or copy text/link), or share public links to Facebook, WhatsApp and X. For Instagram, attach the downloaded image manually. Dog photos are included in PNG export when the image host allows cross-origin canvas access; otherwise a branded text card is exported. No private evidence or personal identifiers are included.

### Languages

Visitors choose English, Georgian or Russian at the top of every page, and the browser remembers the choice. English is the default.

To correct a translation, open `assets/lang-ka.js` (Georgian) or `assets/lang-ru.js` (Russian) and edit the second line of a pair. To add or change text, write the English in `index.html` or inside `tr('…')` in the code, then add the same English line with its translation to both files. `node scripts/check-demo.cjs` lists any text without a translation.

## Structure and production migration

- `index.html`: shared shell and page sections, routed by URL.
- `assets/styles.css`: shared design and responsive page layout.
- `assets/photos/`: stock dog photos stored in this repo; photographers are listed in [CREDITS.md](assets/photos/CREDITS.md).
- `assets/demo-data.js`: replaceable example needs, dogs, allocations and timeline events.
- `assets/demo-store.js`: local storage adapter and simulated account service.
- `assets/i18n.js`, `assets/lang-ka.js`, `assets/lang-ru.js`: language switcher, Georgian text and Russian text.
- `assets/catalog.js`: fundraising catalog, basket dialog, hall of fame, ambassador interactions.
- `assets/impact.js`: allocation tracking, dog timelines, caregiver editor and transitions.
- `assets/badges.js`: derived achievements, privacy-safe share text and square/story PNG generation.
- `assets/router.js`: navigation and explicit member access policy.
- `vercel.json`: sends every page address to `index.html`, so a new page only needs adding to `assets/router.js`.

## Local development (no credentials or cloud account)

Node.js 20+ is the only runtime requirement. No dependency install is needed.

```sh
node scripts/serve-demo.cjs
```

Open http://127.0.0.1:8000. Deep links work; the development server listens only on loopback and uses an explicit file allowlist.

```sh
node scripts/check-demo.cjs
node tests/demo-smoke.cjs
node tests/server-smoke.cjs
```

GitHub Actions runs the same checks on main and pull requests with a read-only token and no project secrets. See the [maintainer checklist](docs/maintainer-setup.md) for settings that must be enabled separately.

The demo stores changes in this browser only. Role switching and privacy are **UI simulations**, not a security boundary. All fixtures can be inspected in client code, and photos are compressed and written to local storage; nothing syncs between users. Do not enter sensitive or real personal information.

For production, replace the demo account and persistence adapters with authenticated APIs. Enforce donor ownership, dog assignment, caregiver/coordinator roles, and record-level visibility server-side; keep audit history and immutable payment/expense references. Store images in private object storage with server-authorized access and explicit publication consent; use the actual payment provider's verified webhook events to create allocations. The current screen and domain modules can remain separate while those service calls replace the demo implementation.

Before accepting donations: verify local costs and needs, establish a recipient/fiscal sponsor and accounting/payout/refund procedures, confirm per-destination adoption/export/import requirements, and replace illustrative data. Remove noindex only when approved to launch.
