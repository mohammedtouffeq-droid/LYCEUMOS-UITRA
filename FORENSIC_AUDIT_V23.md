# Lyceum V23 Forensic Audit

Date: 2026-09-13

## Scope
This audit targets the V23 deployment package and specifically checks route wiring, frontend/backend API references, authentication boundaries, privilege escalation, feature wiring, release artifacts, space assets, and regression safety.

## Findings fixed in this audit

1. Web authentication was made same-origin by default through the Next.js API proxy. Direct frontend media/tutor calls now use the authenticated HttpOnly session cookie rather than a non-existent localStorage token.
2. CORS now explicitly permits the Lyceum web-client headers used by the authenticated API.
3. Missing frontend i18n plumbing was added (`i18n.tsx` and `LanguageSwitcher.tsx`).
4. Missing icon typings/icons were repaired in `Icons.tsx`.
5. Broken `learning-journey` relative import was fixed.
6. Public signup can no longer request privileged roles such as `institution_admin`.
7. Email allowlist admin access now requires a verified email and the allowlist is environment-controlled (`LYCEUM_ADMIN_EMAILS`), with no hardcoded owner emails.
8. Teacher Level 11 endpoints now require `teacher`, `institution_admin`, or `platform_admin` roles.
9. Two previously unauthenticated pedagogy endpoints (`recall`, `feynman`) now require an authenticated session.
10. Frontend environment documentation now defaults `NEXT_PUBLIC_API_URL` to empty so the same-origin proxy is used, and documents the server-only `LYCEUM_BACKEND_URL`.
11. Release caches and bundled runtime/test SQLite databases were removed from the deployment artifact.
12. `SOURCE_SHA256_MANIFEST.txt` was regenerated for the cleaned source tree.

## Automated evidence

- Backend test suite: **219 passed**.
- FastAPI route/method uniqueness: **679 combinations, 0 duplicates**.
- Frontend relative-import scan: **0 missing relative imports**.
- Frontend TypeScript/TSX syntax parsing: **59 non-d.ts source files parsed successfully**.
- Frontend API literal/reference scan: **75 references, 0 unknown backend paths** in the audit scan.
- Local navigation route scan: **65 references, 0 broken app routes**.
- Celestial scene variants: **20**, matching the scene picker system.
- Space preparation and verifier scripts: Node syntax checks passed.
- ZIP integrity: passed before the final cleaned rebuild.

## Important product truth

Contextual Audio in this V23 release is implemented as a **context-aware subtitle overlay system**: a user supplies a media/lecture identifier and transcript text, then the service generates and verifies a contextual overlay. It is not, by itself, a complete live audio transcription/playback pipeline.

## Verification boundaries

A full Next.js production build/typecheck was not executed in this container because the web dependency tree is not installed and the available environment could not reach the npm registry. The source was statically parsed and import/API references were audited instead.

A live browser/mobile-device E2E pass and a real hosted deployment were not executed in this container.
