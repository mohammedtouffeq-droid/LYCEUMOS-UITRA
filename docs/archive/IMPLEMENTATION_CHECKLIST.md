# Lyceum Implementation Checklist — Current Build

- [x] Google authentication flow
- [x] Apple authentication flow with ID-token verification
- [x] Phone OTP flow — fixed `JSONResponse` import
- [x] HttpOnly web session cookies
- [x] Backend authentication/role lookup
- [x] 100% feature access for free accounts
- [x] Premium unlimited-time entitlement
- [x] Free daily learning limit: 3 hours
- [x] Free continuous session limit: 1 hour
- [x] Free maximum sessions: 4/day
- [x] 3-hour cooldown between sessions
- [x] Server-side usage enforcement
- [x] Web heartbeat / limit messaging
- [x] Mobile heartbeat / limit messaging
- [x] Automatic stale-session closure
- [x] Three owner emails configured as lifetime Premium + admin
- [x] Admin grant by email
- [x] Admin grant durations: 7 days, 1/3/6 months, 1/2/3 years, lifetime
- [x] Backend grant enforcement
- [x] Existing learning features preserved
- [x] Regression/security tests: 15 passed

## Deliberately not claimed
- [ ] Production OAuth provider credentials — deployment-specific secrets required
- [ ] Production Twilio credentials — deployment-specific secrets required
- [ ] Production payment gateway credentials/webhooks — deployment-specific merchant setup required


## V21 Future Learning Layer

- [x] Learning Twin derived from real answer history
- [x] AI specialist team using the existing provider abstraction
- [x] Safe local fallback when an AI provider is not configured
- [x] Curriculum translation endpoint with no-fabrication fallback
- [x] AR/VR experience manifests for future device renderers
- [x] Validated physics/engineering simulation labs
- [x] Skill Passport aggregator
- [x] Teacher Assistant structured planning endpoint
- [x] Parent family dashboard with expiring consent invite
- [x] Web Future Lab UI
- [x] Mobile Future screen
- [x] Alembic migration for V21 tables
- [x] Regression + V21 tests
