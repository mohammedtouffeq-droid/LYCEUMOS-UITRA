# Lyceum Local Demo — Launch & 5-Minute Walkthrough (28 December 2026)

> **Scope Notice:** `Local demo • fictional accounts • temporary data`.
> Temporary demo APIs (`/api/doubts`, `/api/classroom-demo`, `/api/ai-tutor/test-stream`) are **disabled by default (HTTP 403)** unless `LYCEUM_LOCAL_DEMO_MODE=true` is explicitly set locally. This is a local demonstration, not production authentication or a commercial release. Render PostgreSQL (`lyceum-db`, PostgreSQL 18) recovery remains open ahead of its **7 January 2027 (21:06 IST)** expiry.

## 1. Local Demo URL & Restart Steps (Windows PowerShell)

```powershell
# From the repository root with Node 24
cd apps/web
npm ci
$env:LYCEUM_LOCAL_DEMO_MODE = "true"
$env:NEXT_PUBLIC_LYCEUM_LOCAL_DEMO_MODE = "true"
npm run build
npx next start -p 3000 -H 127.0.0.1
```

- **Home URL:** `http://127.0.0.1:3000/`
- **Private Study Group & Teacher Demo URL:** `http://127.0.0.1:3000/classroom`
- **AI Tutor URL:** `http://127.0.0.1:3000/tutor`
- **Doubt World URL:** `http://127.0.0.1:3000/doubt-world`

To verify fail-closed mode (demo APIs disabled by default), unset `LYCEUM_LOCAL_DEMO_MODE` and start `npx next start`; `/api/doubts` and `/api/classroom-demo` return `HTTP 403`.

## 2. Five-Minute Teacher-Led Walkthrough

1. **Minute 1 — Teacher Preview & Publish (`http://127.0.0.1:3000/classroom`):**
   - Select **Deccan Model Junior College (Demo) · Section A**, enter as **Ms. Kavitha Rao (Instructor)**.
   - Review the 6-stage Matrices activity and Teacher Answer Key (visible only in Teacher View).
   - Click **Publish Activity to Section** (assigns once to 3 fictional learners: Aarav, Meera, Rohan).
2. **Minute 2 — Learner A Workflow (`Aarav Reddy`):**
   - Click **Switch Demo Account** (or open a second browser profile) and enter as **Aarav Reddy**.
   - Confirm no Teacher Key is shown.
   - In Stage 3 (Guided Practice), enter a wrong sign (`12 + 10 = 22`) → click **Request Hint (English)** and **Request Hint (Roman Hindi)** (answer `2` is withheld).
   - Post the Stage 4 **Class Doubt** (Matrices lesson context carried into the private Section A thread).
   - Complete Stage 5 (**Independent Exit**): enter result `7` and dimensions `1×1` (no answer revealed beforehand).
3. **Minute 3 — Learner B Workflow & 23 Diagnostic (`Meera Nair`):**
   - Switch to **Meera Nair**, reply to Aarav's Section A doubt explaining why `(−2)(5)` is negative, and submit wrong exit `23` with `1×1`.
   - Observe Lyceum asks for the **first product `(−2 × 4)`** before diagnosing a sign error; submit `+8` to confirm the sign error.
4. **Minute 4 — Author Acceptance & Separate Teacher Verification:**
   - Switch back to **Aarav Reddy** (reload page to verify server persistence) and click **Accept Peer Answer**.
   - Switch to **Ms. Kavitha Rao** → **2. Section Doubts** → click **Teacher Verify Separately**.
5. **Minute 5 — Live Class Report & 1-Page Anonymized Print:**
   - Open **3. Class Report & Print**: verify counts (**Assigned 3, Started 2, Missing 1, Assisted 1, Independent Exit 1 of 2**) and the 5-minute reteach recommendation (*predict signs before calculating*) with supporting evidence.
   - Click **Preview 1-Page Anonymized Report** / **Print 1-Page Report** to verify zero learner names and zero private conversations appear on the printed page.
   - Use **Reset Section Demo** to reset ONLY Section A demo data cleanly.

## Check independent practice

After the first exit, try a new row and column. The original exit stays on the report. See [practice design and tests](docs/TRANSFER_REVIEW.md) for the 80-item bank and the 48-hour comparison.
