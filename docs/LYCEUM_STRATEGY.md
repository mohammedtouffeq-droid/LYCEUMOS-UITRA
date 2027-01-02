# Lyceum • What should a learner remember two days later?

2 January 2027 · Product decisions and engineering sequence
[Live app](https://lyceumos-uitra-murex.vercel.app/) · [Release instructions](./LYCEUM_HANDOFF.md)

Build around a repeatable outcome. A learner who got stuck on a question can explain the mistake, solve a different example unaided and show what they remember two days later. Measure that outcome before adding a larger library or paying for compute.

## What people can use now

| A five-minute walkthrough | Evidence and limits |
|---|---|
| [Learn](https://lyceumos-uitra-murex.vercel.app/learn#topics) → search Singapore → Lowest common multiple → answer the bell question → Schedule this topic | 34 selectable packs, including outlines. The new six cover 12 selected maths topics. An example and one check do not constitute exam readiness. |
| [Timetable](https://lyceumos-uitra-murex.vercel.app/settings/timetable) → choose days, start/end, action and reminder → save | Local weekly repeats, overnight activities, overlap warnings and next activity on Home. Reopen the chosen topic from its time slot. Set classes, sleep, breaks and personal events too. |
| Turn on reminders, set quiet hours and optionally send a test notification | Reminders start off. One cue per activity start, with a one-minute delivery window while open. No remote scheduler. Device alerts use generic text. In-app notifications can show the activity title. A browser can sleep. For closed-app reminders, download a 28-day calendar and check alarms in the importing app. Export includes titles. Changes and deletions do not update imported copies. |
| Use Done, Skip or Undo. Review seven days | Count explicit check-ins and scheduled minutes only. 2+ skips exceeding completions for a study block trigger a proposed edit. A student must save it. No automatic inference of attendance. Timetable history is trimmed to 28 days on save. |
| [Coding quest](https://lyceumos-uitra-murex.vercel.app/quest) → miss a challenge → rewind → practise → retry with fresh numbers | Four binary search skills, 12 challenges, 120 XP maximum. Each first independent success earns 10 XP. Hints lead to a review queue. Walk through probes and explain why a sorted array matters. Copy a question to a teacher manually. No arbitrary code execution. |
| Return to Quest after 48 hours and recheck | Compare the first unassisted answer with the first unassisted attempt on a different variant after the delay. Track correct → incorrect too. A missing follow-up remains pending. The timer depends on this device's clock. XP and recall results are separate. |

The new planner and quest save on this browser, shared by anyone using the same browser profile. Avoid private information in titles. Export plan JSON for a personal record. Erase the timetable in Settings or use Clear Guest Data on Home to reset both. Use a separate browser profile on shared computers. No new analytics upload, remote push subscription, learner tracking, account sync or model training. Browser storage can be cleared. The current local planner supports weekly patterns, with no one-date exceptions or daylight-saving conflict editor yet.

## L09–L11 · student accounts, practice and study connections

1. Open [My review](https://lyceumos-uitra-murex.vercel.app/review). Try 11 on the first determinant. The diagonal products are 8 and 3. The review explains the addition mistake and offers a fresh example. Answer 9 without a hint on the next one. Select another topic or reopen the last lesson. A classroom poll never records a personal attempt.
2. With a Lyceum student account, select **Enable check sync** on each device. The app merges check IDs, preserves separate attempts, retries on reconnect and reads back server results before reporting a save. Sync includes topic, question variant, timestamp, result and assistance for Study Stories and My review. Typed answers, guest activity, notes, messages and timetable data are excluded. An already open, authenticated page can queue attempts offline. Reopening while offline can require reconnecting to establish identity.
3. Pause sync before removing local copies on a shared device. The app checks for server copies and keeps unsynced attempts. Pausing leaves server history intact. Account-specific local storage remains accessible to a person with access to the browser profile. Use separate browser profiles. The existing backend stores a bounded log with read/modify/write semantics. A later sync can reconcile retained device copies after concurrent writes. This is not a transactional backup. Add atomic server-side appends, deletion and retention controls before institutional rollout.
4. Review prioritizes misses, guided attempts, due topics, then new topics. A successful independent check advances a 1, 3, 7 or 14 day interval. Repeating early does not extend the interval. The timer uses device time. This is a practice recommendation for eight topics, not an exam score.
5. Open [Study connections](https://lyceumos-uitra-murex.vercel.app/connections). Request a classmate by username and accept on the other account. Share a lesson prompt, report unwanted contact or unfollow. The new view limits messages to preset prompts. Unfollow ends both directions. Blocks apply to the new view. Existing backend clients and the separate Study Rooms service do not share all these controls.
6. Topic circles use the existing FastAPI rooms. They are open to other accounts. Joining is required for the thread. Other clients may expose member names. Keep participation voluntary. Before any school pilot, require institution-level membership, age and consent policies, moderation, server-wide block enforcement and a review of data retention.

### Review and connection updates

My review now tracks first delayed recall per topic, separately from daily scheduling. After a correct independent review, come back at least 48 hours later. The first unaided answer to a different question records the outcome, including a miss. Story answers and hints never substitute for that evidence. Use Needs practice or Due now to narrow the list. Choose Roman Hindi after opening a hint or missing a question. Timing uses the device clock.

Study connections can filter existing connections and open a private practice question from a shared prompt. A circle member can report a message or block its sender under Message safety. The server resolves the sender from a visible message in the joined room. Reporting stores a reference, with no guaranteed response time. No moderator inbox or institutional verification is implied. Other clients may have different safety controls. Never post personal details.

Run the two-account Playwright cases only with a disposable, isolated FastAPI at loopback port 8728, a local database and a loopback Next server. Set LYCEUM_ISOLATED_E2E=1 and LYCEUM_BACKEND_URL=http://127.0.0.1:8728 in that test environment only. Leave LYCEUM_BACKEND_URL_OVERRIDE unset. The ordinary release suite excludes account creation.

## First audience and distribution

1. Start with adult college learners in India studying introductory coding and exam maths. Ask 30 volunteers to show one real study obstacle. Invite ten to return, without collecting a student roster. Watch a learner reach an independent retry on their own phone. Ask which step was confusing.
2. Offer a five-minute teacher demo using a fictional example. A teacher can share a topic link or printable Study Stories worksheet. A student can try a question immediately. Keep sharing voluntary, without personal answers, contacts or rankings in the link.
3. Give the teacher one exercise for the next class based on a common mistake. Ask which exercise they actually reused and how long setup and correction took. Share a second topic only if the first helped.
4. Test support as a service first. Offer a tailored, original revision worksheet, answer key and a guided session to an interested tuition teacher after agreeing on scope, price and delivery. Demonstrate a sample first. Keep free access clear. Do not sell an institutional subscription until accounts, durability, teacher permissions and support are verified. No earnings or score promises.

## Delivery order and stop conditions

| Window | Owner and deliverable | Decision gate |
|---|---|---|
| First 48 hours | Engineering lead confirms backup, isolated restore proof and owner for the reported 7 Jan Render deadline. Ahmed reviews any cutover separately. Product tests the walkthrough on a low-end Android device, including a missed alarm and calendar import. | Preserve all data. Stop production data changes without verified restore, permission and rollback. Fix any broken start or retry before adding topics. |
| Weeks 1–2 | Product interviews and a teacher-reviewed, versioned set of 300 distinct questions across Hindi, English and Hinglish. Record expected answers, accepted equivalent forms, common mistakes, safety cases and unanswerable prompts. Keep a hidden holdout. | Ten willing repeat learners. Identify the top three mistake patterns. Generated binary search test cases are engineering checks and cannot substitute for this evaluation. |
| Weeks 3–4 | Engineering implements one account path, explicit consent, session revocation, recovery, tenant-checked membership, offline changes with a conflict preview, export, deletion and tests in isolation. | No silent overwrites. Two-device and two-institution checks pass before a real class is invited. |
| Weeks 5–6 | Content lead builds a note tutor that cites page and passage or abstains. Check steps with deterministic maths, require two solution paths where useful, log disputed items for educator review. Add opt-in private misconception tags and prerequisite links. | At least 90% correct on the held-out evaluation, broken down by language and topic. Review every serious error. No rollout with unresolved serious safety incidents. |
| Weeks 7–8 | Engineering adds teacher-approved PDF packs and a genuinely isolated coding runner with strict time, memory and output limits, network disabled, no credentials and disposable execution. | Verify reference solutions, partial credit, error recovery, data deletion and safe isolation before enabling execution. |
| Weeks 9–13 | Product grows from 100 consenting adults to 500 only after reviewing failed answers. Test demand for offline packs and optional calendar exceptions. Engineering tests load on synthetic data, alert deduplication, and accessibility. | Week-four return target at least 25%. Pause if support load grows faster than use or a language group falls behind. |
| Months 4–6 | Add timed mock exams and offline revision. Consider paid convenience features following a cost and quality review. | Seek 1,000 weekly learners, 30% week-four return, at least 95% verified answer accuracy, known cost per active learner and p95 response time under 6 s. These are targets. |
| Schools and regions | Pilot one approved class before expanding to three schools. Teacher, privacy and safety leads review age rules, guardian processes, reporting and local obligations in each market. | No public stranger messaging, behavioural advertising or automated proctoring. No school release without independent security and local legal review. |

## How to measure usefulness

- For each assigned skill, show invited, first unaided attempt, eligible after 48 hours, returned, paired and still waiting. Report wrong → right, right → wrong, right → right and wrong → wrong separately. Show denominators. Compare like-for-like difficulty. Drill results alone do not demonstrate causality.
- Week-four return = learners with a meaningful attempt on days 22–28 divided by all first-attempt learners in the same eligible cohort. Exclude page views. Measure via a voluntary pilot with aggregate results until separate analytics consent is available.
- Compare teacher setup, checking and correction time for two similar runs. Investigate participation below 80% and look for a 20% reduction in teacher time on run two. Record language, connectivity and device access issues separately from learning mistakes.
- Repeat-use design should reward retrieval and teach-back. Keep daily goals optional. Avoid streak loss, public pressure and endless alerts. Offer a short session when someone repeatedly skips. Future experiment: let a learner choose a back-up time if college runs late.

## Curriculum expansion queue

Use one shared concept graph with separate mappings by country, state, board, grade, language, syllabus year, subject, chapter and objective. Each mapping needs an official URL, effective year, source location, permitted use, review date and reviewer. Track outline, worked example, verified answer, independent retry and delayed check separately. Show missing items openly. A source link does not license redistribution.

| New selection | Authority or reference | Coverage in this release |
|---|---|---|
| Telangana Class 9 | [SCERT](https://scert.telangana.gov.in/PDF/publication/ebooks/9EM_MAT.pdf#page=11) | Polynomial zeros and coordinate substitution |
| Singapore Secondary 1 | [MOE](https://www.moe.gov.sg/-/media/files/secondary/syllabuses/maths/2020-express_na-maths_syllabuses.ashx#page=27) | Highest common factor and lowest common multiple |
| South Africa Grade 10 | [CAPS](https://www.education.gov.za/portals/0/documents/policies/caps/final%20maths%2010%2011%2012%20%20september%202010.pdf?ver=2010-09-07-114611-883#page=15) | Binomial products and squares |
| British Columbia Grade 10 | [BC curriculum](https://curriculum.gov.bc.ca/sites/curriculum.gov.bc.ca/files/curriculum/mathematics/en_mathematics_10_foundations-of-mathematics-and-pre-calculus_elab.pdf#page=9) | Difference of squares and right triangle sine |
| New Zealand Year 9 | [Ministry of Education](https://www.education.govt.nz/parents-and-caregivers/schools-year-0-13/parent-portal/guide-for-the-new-zealand-curriculum-years-9-to-10/year-9-new-zealand-curriculum/maths-and-statistics-in-year-9) | Formula substitution and two-step equations |
| Ireland Junior Cycle | [Curriculum Online](https://www.curriculumonline.ie/getmedia/6a7f1ff5-9b9e-4d71-8e1f-6d4f932191db/JC_Mathematics_Specification.pdf#page=11) | Expressions and equation balance |

The examples are original and English-language. References indicate topic fit only. Verify current local editions before making syllabus-completion claims. Next, prioritize Telangana Intermediate MPC and teacher-reviewed Telugu, Hindi and English equivalents. Fill the highest-requested outline gaps for existing Indian states. Select further states and countries from unmet learner searches collected only with consent. Require a local educator, a second answer reviewer, a mobile rendering check and a review date before publishing a complete unit. Retire stale mappings while preserving saved progress.

## Engineering boundaries

Keep the existing web application and modular backend. A timed local cue uses browser permission and the clock, with a calendar fallback. Future remote push requires opt-in per device, quiet hours, time-zone updates, retraction and deletion. No message body should reveal a learner's private schedule.

Before GPU work, benchmark retrieval and a deterministic verifier against two small candidate models on the same licensed evaluation set. Compare correctness, source support, memory, latency and cost per resolved doubt. Require an authorized compute budget and isolation before provisioning. Consider adaptation only for residual errors. Keep account identity separate from learning content. Default training consent off. Never train on minors' data. No automatic upload of private notes or classroom conversations.

Keep changes in the shared repository. Run the web verify command and all main-branch Playwright specs, including planner.spec.ts. Confirm the deployed build label, topic links, cross-midnight conflicts, denial of notification permission, quiet hours, calendar import, delayed checks, and guest reset. Revert only this frontend release if it regresses. Follow the handoff for previews, main and database separation.
