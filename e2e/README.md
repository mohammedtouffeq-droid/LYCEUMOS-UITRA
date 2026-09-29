# Lyceum browser E2E gate

The release workflow installs Playwright and Chromium, starts the production Next.js server, and runs browser checks here.

Add application-specific Playwright specs here for the critical journeys:

- public landing page
- login/registration
- dashboard
- curriculum/course/lesson
- practice/quiz submission
- progress persistence
- tutor
- language switching
- offline/online synchronization
- logout

A missing spec is intentionally not interpreted as a PASS.
