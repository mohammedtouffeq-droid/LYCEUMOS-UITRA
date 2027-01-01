# Lyceum frontend handoff · 1 January 2027

The shared repository is [mohammedtouffeq-droid/LYCEUMOS-UITRA](https://github.com/mohammedtouffeq-droid/LYCEUMOS-UITRA).
The public link is [lyceumos-uitra-murex.vercel.app](https://lyceumos-uitra-murex.vercel.app/). The Vercel project is lyceumos-uitra. Use the stable domain for bookmarks. A deployment-specific URL can stay on an old revision. Compare the 7-character build label at the bottom of Home with the deployed main commit.

## Working alongside Antigravity

1. Fetch origin, check the remote URL, status, branch and worktrees. Preserve every existing workspace, including dirty files. Start frontend changes from the latest origin/main in a separate worktree. Use a different short-lived branch for each editor. Agree on file ownership before editing a shared page.
2. The production web source is apps/web. Main and feat/lyceum-reviewed-delivery have different backend histories. The reviewed branch contains additional server and school work. Do not merge that branch wholesale into production for a frontend release. Older clean-startup and stage0 branches are historical inputs. Avoid publishing from stale local worktrees.
3. Use the pinned npm lockfile in apps/web. Run npm ci, npm run verify and npm run start there. Run the browser tests from the repository root with NODE_PATH pointing to apps/web/node_modules. Use Playwright Chromium. Keep demo flags off. Run write tests only against a disposable local test environment. Never enter student records, production keys or private database URLs into tests or reports.
4. Fetch again before publishing. Compare the branch diff against the new main, resolve overlaps with the other editor, run the affected checks again, then share the commit, preview and test evidence. Avoid force pushes. Keep production promotions within Ahmed's approval. Production database, Render, paid services and destructive cleanup require separate authorization.
5. After release verify the stable domain and GitHub Actions independently. A successful Vercel build does not prove the end-to-end tests or live backend work. Report skipped and failed cases. Roll back by reverting only the affected release through a reviewed change.

## Demonstrate the current learning flow

- Open [Study Stories](https://lyceumos-uitra-murex.vercel.app/stories) on the public site, try a question, use the explanation, then solve the second question. Copy a lesson link to share its topic only. Videos are optional embeds of curated lectures. The teaching cue supports English and Roman Hindi. The questions are in English.
- In /stories?mode=teacher enter anonymous show-of-hands counts. Reveal and retry. The counts are temporary. No real-time student submissions or server records are created. Print sets A and B and separate keys at /stories/worksheet.
- /learn#topics restores syllabus selection, worked examples, quiz and optional device-local progress. Home's Clear Guest Data clears the syllabus and story results.
- The previous release f45a78a passed its build but 18 browser tests failed. Current route tests cover the actual replacement flows for retired pages, including school gates, course discovery, practice and exams. They do not certify the old studios, open guest messaging, global rewards or social features. The two-user study-room write test requires a local Supabase instance with synthetic users and remains separate from public smoke checks.

## Outstanding

Verify school authentication and institutional membership end-to-end against an authorized staging service before offering student accounts. Keep public profiles, follow requests, mutual-only messaging, calling and group controls in a separate safety and permissions review. Confirm the database recovery and expiry status with the owner separately. No database or Render cutover is part of this frontend release.
