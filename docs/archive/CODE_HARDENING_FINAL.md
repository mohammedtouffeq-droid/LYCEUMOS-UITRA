# Lyceum Final Code Hardening

## Verified in this release

- Backend regression suite: **38 passed** in the release environment.
- FastAPI import/startup route discovery: **PASS**.
- Route/method collision audit: **PASS**.
- Python compilation: **PASS**.
- Alembic revision chain: **one head** (`20260827_40`).
- Fresh SQLite `alembic upgrade head`: **PASS**.
- No release `.tmp`, `.bak`, `~`, `.pyc`, or `.pyo` artifacts: **PASS**.
- Web TS/TSX syntax parsing: **PASS** for 15 files using the installed TypeScript parser.
- Mobile TS/TSX syntax parsing: **PASS** for 11 files using the installed TypeScript parser.
- Web strict TypeScript configuration and release scripts: **PASS**.
- Mobile typecheck configuration: **PASS**.
- Apple OAuth callback accepts both query and `response_mode=form_post` parameters; production Apple state cookie uses `SameSite=None; Secure`.
- Google OAuth callback requires a verified email claim.
- Production settings reject weak JWT secrets, wildcard CORS, and missing Redis where required.

## Honest external prerequisites

A repository cannot create third-party accounts or credentials. These remain deployment checks:

- Real Google OAuth client configuration.
- Real Apple Developer configuration and keys.
- Real SMS/OTP provider configuration.
- Razorpay/Stripe merchant accounts and webhook secrets.
- Cloud provider account, CDN/DNS, managed PostgreSQL/Redis/object storage.
- Real cross-region failover and million-user load drills.

Those are intentionally not faked inside source code.

## Node dependency lock

A genuine `apps/web/package-lock.json` is **not hand-authored**. It should be generated in a networked environment with the pinned Node/npm versions from `.nvmrc`/`package.json`, then committed and used with `npm ci`. This release adds strict type/build scripts and CI verification without fabricating a lockfile with unverifiable integrity hashes.

- Backend container runs as a non-root UID and has an HTTP healthcheck.
- Database migrations run as a dedicated one-shot Compose/Kubernetes job rather than concurrently from every API replica.

- Browser OTP auth no longer stores bearer tokens in localStorage; the web flow relies on the HttpOnly session cookie.
- Native mobile bearer tokens use Expo SecureStore rather than AsyncStorage.
