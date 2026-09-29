# Lyceum V22 — Globalization Foundation

This release adds six foundations: regional routing, centralized localization, privacy/compliance operations, multi-currency/tax quoting, offline-first sync, and privacy-first BCI readiness.

## Regional routing
`/api/region/route` selects a region from the user's country/profile and exposes whether a regional database endpoint is configured. `infrastructure/edge/cloudflare-worker.js` is a deployable edge-router reference; real origin pools and health checks remain cloud-account configuration.

## Localization
`/api/globalization/locales` exposes supported locales. `/api/globalization/translate` uses an optional server-side translation provider and caches results. Never place an API key in browser/mobile code.

## Privacy
The service stores consent records and privacy requests and exposes user-data export. The engine models common rights under GDPR, CCPA/CPRA, and India's DPDP framework. It is an engineering control layer, not legal certification. GDPR includes access, rectification, erasure, restriction, portability and objection rights; California provides know/delete/correct/opt-out/limit-sensitive-use rights; India's DPDP Act establishes notice, consent and withdrawal concepts. See official references in `docs/PRIVACY.md`.

## Billing
`/api/globalization/billing/plans` and `/api/globalization/billing/quote` support INR, USD, EUR, GBP, AED, AUD, CAD and JPY with configured reference FX rates and jurisdiction tax rules. Live tax calculation/invoicing and payment collection should be delegated to the deployed payment/tax provider.

## Offline
The web app registers `public/sw.js` and stores operations in IndexedDB. The backend merge endpoint applies deterministic LWW ordering (`logical_clock`, `device_id`, `op_id`) to make offline merges idempotent. It is suitable for learning metadata/settings, not simultaneous rich-text editing.

## BCI readiness
The BCI boundary is disabled by default, requires explicit opt-in, and accepts only normalized 0..1 aggregate learning signals. Lyceum does not ingest raw brainwave streams and does not attempt to control a person's brain or physiology.
