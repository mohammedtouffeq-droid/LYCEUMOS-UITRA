# Lyceum — Final Code-Hardened Release

## Verified result

- Backend + hardening tests: **43 passed, 0 failed**
- FastAPI import: PASS
- 211 route definitions loaded
- Route/method collision audit: PASS
- Python compilation: PASS
- Alembic graph: PASS, exactly one head (`20260827_40`)
- Fresh SQLite migration to head: PASS
- No release temp/cache artifacts: PASS
- Web TS/TSX syntax parse: PASS (15 files)
- Mobile TS/TSX syntax parse: PASS (11 files)
- YAML configuration parse: PASS for Compose and Kubernetes manifests
- OTP/auth hardening tests: PASS
- Container hardening regression tests: PASS

## Key improvements in this release

1. Fixed the forensic release test so test-generated `__pycache__` does not create false failures while stray bytecode and temp files remain prohibited from releases.
2. Added strict Next.js TypeScript configuration, Node/npm engine constraints, syntax-check/typecheck/build/verify scripts, and CI steps.
3. Added mobile TypeScript configuration and secure token storage with Expo SecureStore.
4. Hardened browser OTP authentication to avoid localStorage bearer tokens; the web flow uses the HttpOnly session cookie.
5. Hardened Google OAuth to require a verified email claim.
6. Hardened Apple OAuth for `response_mode=form_post` and production cross-site state cookies.
7. Separated database migrations from API startup in Docker Compose/Kubernetes so replicas do not race migrations.
8. Runs the backend image as a non-root UID with health checks.
9. Added final regression tests for all of the above.

## External verification still required

This repository does not contain third-party credentials and cannot provision real cloud accounts. Live verification still requires:

- Real Google/Apple/OTP provider configuration.
- Real Razorpay/Stripe merchant configuration for payment E2E.
- Real AWS/GCP/Azure and Cloudflare resources for deployment, CDN, DNS, multi-region routing, failover, and scale drills.
- A networked npm environment to generate and commit a genuine `apps/web/package-lock.json` and run `npm ci` + the real Next.js production build.

Those are deliberately not faked or marked green by repository-only tests.
