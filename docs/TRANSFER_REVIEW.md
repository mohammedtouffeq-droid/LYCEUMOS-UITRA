# From a first mistake to a delayed check

## What this feature answers

A teacher sees a learner miss the sign of a product on Monday. Can the learner calculate a different product now? What happens when they return two days later? A correct answer on one retry gives the teacher one more observation. It does not certify mastery.

[Google Classroom practice sets](https://support.google.com/edu/classroom/answer/16642670?hl=en-IN) offer hints and practice resources. [Khan Academy reports](https://support.khanacademy.org/hc/en-us/articles/360031052391-How-do-I-use-reports-to-view-my-student-s-Mastery-and-Assignment-scores) already let teachers examine assignment scores and skills. The [IES practice guide](https://ies.ed.gov/ncee/wwc/PracticeGuide/1) recommends spacing practice and using active retrieval. The 48-hour interval is a local product choice. These sources do not establish an optimal interval, a worldwide first or a measured effect in Lyceum.

## Try one lesson

Follow the [local demo setup](../DEMO_WALKTHROUGH.md). Use fictional learners. Publish the Matrices activity and submit an independent exit. For 23, record the first product before drawing a conclusion. Open the optional fresh problem in the same classroom. Enter both signed products, the sum and the shape. A worked example and a Roman Hindi explanation become available after submission.

Open the teacher report. The first and latest counters count learners, so one learner doing ten problems never counts as ten learners. A first miss followed by a correct latest answer is visible separately. An absent learner contributes no score. The delayed comparison uses only scored pairs. The exit checks dimensions and the delayed question checks the scalar value, so the comparison cannot establish a specific change in sign knowledge. A missed delayed check calls for new evidence.

## Code review and design decisions

- The old first exit and 48-hour totals could not show who had two scored responses. The server now computes paired outcomes and tracks pending review separately.
- The former hint action accepted independent stage IDs. It is restricted to guided practice. A scoped request ID protects against resubmission without confusing two learners who used the same ID.
- A valid first result cannot be replaced by a fresh practice answer. The server picks the next item, rejects stale items and records a bounded history. The learner receives the current prompt and feedback for the preceding attempt.
- The first error classification checks magnitudes, signs, addition and shape in order. It describes submitted work, never a learner's intention. Repeated sign errors trigger another problem with a negative operand in the same position while available.
- The demo remains a local file-backed simulation with selectable identities. The hosted environment checks are additional safeguards. Real membership, durable storage, concurrency and account recovery still need separate release tests. The generated bank belongs to low-stakes practice.
- The scope is one lesson. No external model, public leaderboard, billing or analytics was added.

## Verification on Node 24

Run `node scripts/build_transfer_bank.mjs --trace` to reproduce the 80 selection rounds. Each round checks the least represented operand position and result sign, scores candidates by reuse, adds one new pair and validates the entire growing bank. The eight groups finish at ten items each. Use `--write` only when intentionally changing the bank. Preserve old question identifiers before using any future revisions with persistent records.

Run `node scripts/eval_assembled.mjs` to test 80 sequential classroom rounds in an isolated store with 400 grading variants, first-attempt preservation, stale sends, timing, roles, counts and reset. The Next response wrapper is substituted in this test. Run `e2e/lyceum_today_delivery.spec.ts` against a local demo build for actual HTTP and browser behavior.

## What to test next

Ask a teacher to choose a five-minute warm-up from the report and explain the evidence supporting that choice. Compare their decision with a blinded review of the same fictional responses. Record disagreements before adding another chapter. No learning gains or school endorsement are claimed.
