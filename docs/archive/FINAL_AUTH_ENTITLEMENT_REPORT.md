# Lyceum — Authentication & Access Final Update

## Plan change
Lyceum no longer uses a 70% feature / 30% locked-feature model.

- **Free:** every Lyceum feature is available (100% feature access), with a server-enforced **3 hours/day** learning-time limit.
- **Premium:** every feature is available with **unlimited learning time**.

## Free time policy
- Daily allowance: **180 minutes**
- Maximum continuous session: **60 minutes**
- Maximum sessions per day: **4**
- Cooldown after each session: **3 hours**
- Server records session time and rejects protected learning API requests when a session is not available.
- A stale/closed client session is automatically closed after the server stops receiving heartbeats, charging at most the last observed minute.
- The web and mobile clients send heartbeats every 30 seconds while the app is active.

## User messaging
When the limit is reached, the API returns a structured `LEARNING_LIMIT` response with a human-readable message. The clients surface this message instead of silently failing.

## Admin/VIP
Owner admin/VIP access is environment-controlled via `LYCEUM_ADMIN_EMAILS` and `LYCEUM_VIP_EMAILS` (comma-separated, set on the deployment platform's secret manager). No real emails are committed to source or documentation as of the 2026-09-14 cleanup.

Any of the configured owners can grant Premium by email for 7 days, 1/3/6 months, 1/2/3 years, or lifetime. Grants are enforced by the backend.

## OTP bug
The phone OTP route now explicitly imports `JSONResponse`; the previous runtime NameError is fixed.

## Verification
- Backend test suite: **15 passed**
- Python compile checks: passed
- ZIP integrity: verified after packaging
