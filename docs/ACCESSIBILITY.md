# Accessibility

Web UI uses semantic controls, visible focus, responsive layout and text-first interactions. The design system should be tested with NVDA/VoiceOver/TalkBack, keyboard-only navigation and WCAG 2.2 AA checks.

Language packs are separated from UI code so Hindi, Urdu and regional translations can be added without duplicating pages. The mobile app uses native controls so screen readers can announce labels.

Reading-mode guidance: increase line-height, letter spacing and font size without changing the learning content. A production release should bundle a licensed dyslexia-friendly font such as OpenDyslexic if that is desired by the accessibility review.
