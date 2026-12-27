# RxDaily — Mandatory 3-Pass Clinical Triple-Check Checklist

Every RxDaily case (both manual builds and daily 6:00 AM automated runs) **MUST** complete all 3 passes below with **zero shortcuts** before `git commit` or `git push`.

---

## Pass 1 — Renal Math & Live Canadian Guideline Verification (Author Pass)
1. **Verify Renal Math via Node:**
   - Recompute **Cockcroft-Gault CrCl** (checking ABW vs IBW/AdjBW when actual weight < IBW or BMI >= 30 / actual > 120% IBW) and **CKD-EPI 2021 eGFR** (creatinine, race-free) for both today's and prior SCr (`umol/L`).
   - Confirm reported lab values match within `<= 1 mL/min` (validator fails at `> 2 mL/min`).
2. **Actively Verify Against Authoritative Canadian Guidelines (`google_search`):**
   - Check **whichever authoritative Canadian guidelines and product monographs apply to the case** (e.g., CPS/RxTx, CCS, Diabetes Canada, KDIGO, Hypertension Canada, Thrombosis Canada, CTS, AMMI Canada, Bugs & Drugs, CANMAT, SOGC, Osteoporosis Canada, CRA, CAG, BC Guidelines, Health Canada Product Monographs, Beers Criteria — **not limited to these examples**).
   - Explicitly verify:
     - Exact scoring systems and algorithms (e.g., CCS CHADS-65 binary algorithm vs CHADS2; Padua score; Anthonisen criteria).
     - Exact renal/age/weight dose-reduction cutoffs (e.g., DOAC 2-of-3 criteria vs CrCl cutoffs, SGLT2i eGFR/ACR thresholds, metformin eGFR < 30 hold, Health Canada age-based max doses).
     - **Complete Therapy Check:** Whenever discontinuing a culprit drug leaves an underlying condition uncontrolled (e.g., hypertension, asthma, atrial fibrillation, infection, pain), confirm a Canadian **first-line** replacement is initiated.
3. **Verify Every Primary & `acceptableAlternatives` Regimen (First-Line ONLY):**
   - Include **Canadian guideline-recommended first-line regimens ONLY** in `acceptableAlternatives[]` (never second-line or suboptimal agents). If only one exact action exists (e.g., holding metformin in AKI or stopping verapamil in HFrEF), set `acceptableAlternatives: []`.
   - Confirm **every** drug in `recommendation` and `acceptableAlternatives` is:
     - Marketed in Canada with real available dosage strengths/formulations,
     - Safe for the patient's exact CrCl/eGFR, age, allergies, and lab values,
     - Free of new clinically significant drug-drug interactions with the remaining medication list,
     - Written as a complete 1-line ISMP Canada–safe order (exact drug, dose, route, frequency, and duration if finite; no `D/C`, `QD`, `QOD`, `U`, trailing zeros, dosing ranges, or `"OR"`).

---

## Pass 2 — Whole-Chart, PRN-Indication & Distractor Integrity Audit
Cross-check `HPI`, `Vitals`, `Exam`, `PMHx`, `Medications`, `Labs`, `Diagnostics`, and `Hints` side-by-side against `data/keys/XXX.json`:
1. **Strict PY1–PY3 Condition Pool:** Confirm all 5–6 PMHx conditions (both active DTPs and stable distractors) strictly belong to `docs/BLUEPRINT.md` Section 2.3.
2. **Clean Distractors:** Confirm every condition listed under `"Stable / No Change Needed"` has **100% at-target** labs, vitals, and exam findings — no stray abnormal lipids, unexplained peripheral edema, or ambiguous symptoms that look like an unintended extra DTP.
3. **Accurate Classification:** Any PMHx condition actively impacted by a DTP must **not** be falsely classified as unchanged/stable (place under `"Other / Addressed Above"` or exclude from unchanged distractors).
4. **PRN-Only Medication Indications:**
   - **Scheduled (non-PRN) medications:** Zero drug indications in `sig`.
   - **PRN medications ONLY:** MUST include the indication in `sig` for clinical clarification (e.g., `500 mg PO q6h PRN for mild left knee pain`).
5. **Prior Lab Timing & Unflagged Labs:** Every non-empty `previous` lab value states when it was collected in parentheses (e.g., `(3 mo ago)`), Canadian SI units only, CrCl included, zero `H`/`L` flags.
6. **Hint Alignment:** All 3 hints align cleanly with the finalized DTPs without spoiling answers or DTP count.

---

## Pass 3 — Dual Independent Blind-Solve Pharmacist Review (2 Subagents in Parallel)
Spawn **two independent `self` subagents concurrently** (`Model: "inherit"`, fresh conversation contexts, live web search enabled):
- **Reviewer #1** and **Reviewer #2** each independently follow this strict 2-phase protocol:
  1. **Phase A — Blind Solve:** Read **ONLY `data/cases/XXX.json`** first (do NOT open `data/keys/XXX.json` yet). Independently solve the case as a Canadian clinical pharmacist — list every DTP detected, Canadian first-line recommendations, and any chart ambiguities or suspected unintended DTPs.
  2. **Phase B — Adversarial Key Audit:** Only *after* completing the blind solve, read `data/keys/XXX.json` and audit it against the blind solve + live Canadian guidelines:
     - Did the blind solve find any unintended extra DTP or miss an intended DTP?
     - Does any stronger Canadian **first-line** therapy beat the drafted `recommendation`?
     - Are **all** Canadian guideline-recommended **first-line** equivalent regimens listed in `acceptableAlternatives` (with exact ISMP-safe Canadian dosing and **zero** second-line agents)?
     - Are there any renal math, dosing, allergy, DDI, PRN-indication, or guideline wording errors?
  3. Return an explicit verdict: **`APPROVED`** or **`REVISE`** (with itemized findings).

### Unanimous Consensus Gate (`2/2 APPROVED`)
- Compare **Reviewer #1** and **Reviewer #2** reports.
- If **either** reviewer returns `REVISE`, flags any clinical or chart concern, or disagrees with the other reviewer:
  1. Verify the disputed point against authoritative Canadian guidelines,
  2. Update `data/cases/XXX.json` and/or `data/keys/XXX.json`,
  3. **Re-run Pass 3** until **both** independent reviewers return **`APPROVED`** with zero discrepancies.
- Record the verified sign-off in `data/keys/XXX.json`:
  ```json
  "clinicalAudit": {
    "pass1MathAndGuidelines": true,
    "pass2ChartAndDistractors": true,
    "pass3DualIndependentReview": true,
    "reviewer1Verdict": "APPROVED",
    "reviewer2Verdict": "APPROVED",
    "guidelinesChecked": ["..."]
  }
  ```
- Only then run `node scripts/build.mjs && node scripts/validate.mjs`, confirm exit code `0`, and commit/push.
