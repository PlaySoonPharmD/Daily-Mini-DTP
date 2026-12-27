# RxDaily — Complete Product, Clinical & Technical Blueprint

A portable, implementation-ready specification for **RxDaily**: a 10-minute daily pharmacy Drug Therapy Problem (DTP) puzzle built for Canadian pharmacy practice and Discord friend-group sharing. Designed to be used directly in **Antigravity**, any AI coding IDE, or a standalone web/automation pipeline.

## 1. Product Overview & Core Principles

| Dimension | Specification |
| :--- | :--- |
| **Core Loop** | 10-minute daily clinical pharmacy puzzle modeled on compact Canadian/UBC-style patient cases |
| **Target Audience** | Pharmacy students & friends playing together and sharing results in Discord |
| **Daily Schedule** | Generated daily around **6:00 AM Pacific Time** |
| **Spoiler Policy** | **Zero answers** in the daily chat drop or interactive browser puzzle; answers revealed separately on demand |
| **Grading Policy** | **No automated grading** and **no PNG result card**; 1-tap text copy with Discord `||spoiler||` tags and a fun Confidence Tag |
| **Default Theme** | **Light Mode** by default (with a Dark Mode toggle in the header) |
| **Delivery Outputs** | (1) Discord-ready copy-paste text drop + (2) Extractable, zero-dependency interactive `.html` puzzle (or hosted static web URL for iPhone Safari) |

## 2. Clinical Case Generation Rules

### 2.1 Structural Constraints
- **Puzzle Identity:** Every puzzle has a sequential ID, date, and care setting (e.g., `RxDaily #001 • Dec 25, 2026 • Community Pharmacy`).
- **Randomized Topics (Strict PY1–PY3 Only):** No fixed weekly curriculum. **Every single PMHx condition (both active DTPs and stable distractors) must come strictly from the Section 2.3 PY1, PY2, and PY3 condition pool—never include conditions outside PY1–PY3** (e.g., no BPH or out-of-curriculum topics). Randomly combine across settings (Community Pharmacy, General Medicine Ward, Outpatient Clinic, Emergency Department).
- **Medical Conditions (PMHx):** Include **5 to 6 medical conditions** per patient:
  - **1 to 3 conditions** have active, solvable pharmacotherapy problems (matching the DTP count below).
  - Remaining conditions are well-controlled, stable distractors requiring no therapy changes.
- **Variable DTP Distribution (Max 3 Core Pharmacotherapy DTPs):**
  - **70% of puzzles:** 3 core DTPs
  - **20% of puzzles:** 2 core DTPs
  - **10% of puzzles:** 1 core DTP
  - **In scope:** Drug-drug interactions, contraindications, renal/hepatic dose mismatches, subtherapeutic or supratherapeutic dosing, adverse drug reactions, untreated acute/chronic pharmacotherapy needs, unnecessary active medications.
  - **Out of scope:** Routine immunization gaps, general smoking cessation, or diet/exercise counseling—unless directly driving an acute pharmacotherapy DTP.
- **Target Player Output:** **Simple DTPs + 1-line drug recommendations** (exact drug, dose, route, frequency, and finite duration if applicable). **Do not include NESA category chips or labels** in the scratchpad.

### 2.2 Canadian Clinical Practice & Formatting Standards
- **Drug Names:** Use Canadian generic/brand names (e.g., `salbutamol`, `acetaminophen`, `ramipril`, `perindopril`, `apixaban`, `gliclazide`, `rosuvastatin`).
- **Lab Units (Canadian SI Only):** Never mix US conventional units (`mg/dL`). Always include **CrCl (`mL/min`) directly in the lab table** alongside SCr and eGFR (no separate CrCl calculator):
  - Electrolytes, Glucose, Urea, Ca, PO4, Mg, Lactate: `mmol/L`
  - SCr, Bilirubin: `umol/L`
  - eGFR: `mL/min/1.73m2`
  - CrCl (Cockcroft-Gault): `mL/min`
  - Hgb, Albumin: `g/L`
  - WBC, Platelets: `x 10^9/L`
  - TSH: `mIU/L`, HbA1c: `%`, iPTH: `pmol/L`, ACR: `mg/mmol`
  - **Prior Lab Timing:** Always include when each prior lab value was taken in parentheses (e.g., `94 umol/L (3 mo ago)`, `124 g/L (1 yr ago)`) on **every** non-empty `previous` lab row.
- **ISMP Canada Safety Conventions (Answer Key):** Never use error-prone abbreviations (`D/C`, `U`, `QD`, `QOD`, trailing zeros like `5.0 mg`). Always write `Discontinue`, `units`, `daily`, and `5 mg`. Never offer dosing ranges or `"OR"` alternatives inside `recommendation` or any individual `acceptableAlternatives` string. Keep `recommendation` as one crisp Canadian first-line order, and list all clinically equivalent **Canadian guideline-recommended first-line regimens ONLY** in `acceptableAlternatives[]` (each as its own complete 1-line ISMP-safe order).
- **Strict No-Spoiler Chart Rules:**
  - Never bold abnormal lab values or attach `H`/`L` flags.
  - **PRN-Only Medication Indications:** Never list drug indications on scheduled (non-PRN) medications. For **PRN medications ONLY**, always include the indication in `sig` for clinical clarification (e.g., `500 mg PO q6h PRN for mild knee pain`, `20 mg PO PRN for occasional heartburn`).
  - Never embed hints or answers inside the patient chart prose.
- **Mandatory 3-Pass Clinical Triple-Check Gate:** Every case must pass all 3 verification passes in `docs/CLINICAL_AUDIT_CHECKLIST.md` — including live Canadian guideline verification (Pass 1), whole-chart/distractor audit (Pass 2), and **two independent blind-solve pharmacist subagents** returning unanimous `2/2 APPROVED` consensus (Pass 3) — before committing or pushing.

### 2.3 Randomized Condition Pool (PY1–PY3)

| Year | Organ System / Block | Conditions |
| :--- | :--- | :--- |
| **PY1** | Infectious Disease (ID) | CAP, Vulvovaginal candidiasis (VVC), UTI, *C. difficile* infection |
| **PY1** | Dermatology (DERM) | Acne, Lice/Scabies, Impetigo, Cellulitis, Bite wounds, Rosacea, Psoriasis, Onychomycosis, Atopic/allergic dermatitis |
| **PY1** | Musculoskeletal (MSK) | Neck/back pain, Sports injuries, Osteoarthritis, Gout, Bone/joint infection, Rheumatoid arthritis |
| **PY1** | Hematology (HEME) | Iron deficiency anemia, VTE, Drug-associated bleeding, HIT, VTE prophylaxis |
| **PY1** | HEENT | Sinusitis, Allergic rhinitis, Pharyngitis, Oral candidiasis, Otitis media, Otitis externa, Glaucoma, Conjunctivitis, Blepharitis, Dry eye |
| **PY2** | Respiratory (RESP) | Asthma & exacerbations, Influenza, Pertussis, Croup, Bronchitis, COPD & exacerbations, HAP, Cystic fibrosis |
| **PY2** | Cardiovascular (CV) | Hypertension, Sodium/water disorders, Dyslipidemia, Heart failure, ACS (Angina/MI), Atrial fibrillation, Pericarditis |
| **PY2** | Nephrology (NEPHRO) | CKD, AKI, CKD-MBD, Hypophosphatemia, Hypercalcemia, Metabolic acidosis |
| **PY2** | Endocrinology (ENDO) | Thyroid disorders, Osteoporosis, Adrenal disorders, Diabetes mellitus Type 1 & Type 2, Diabetic nephropathy |
| **PY2** | Neurology (NEURO) | Insomnia, Epilepsy, Chronic pain, Acute pain, Migraine, Stroke, Parkinson disease, Multiple sclerosis, Dementia/Alzheimer disease |
| **PY3** | Psychiatry (PSYC) | Major depressive disorder, Anxiety disorders, Schizophrenia, Bipolar disorder, ADHD, Alcohol use disorder, Opioid use disorder |
| **PY3** | Gastroenterology (GI) | Diarrhea, Constipation, N/V, PUD (*H. pylori*/NSAID), GERD, Herpes labialis, Aphthous ulcer, Portal HTN, Ascites, Hepatic encephalopathy, SBP, GI bleed, IBD (UC/Crohn), Hemorrhoids, IBS |
| **PY3** | Oncology (ONC) | Supportive care (anemia, thrombocytopenia, DVT, febrile neutropenia, CINV/mucositis), Palliative pain management (opioids) |

### 2.4 Non-Spoiler Clinical Hints (3 Tiers)
Do **not** include a DTP count hint or a NESA category hint. Every puzzle ships with 3 optional clinical hints hidden behind clicks:
1. **Rule-Out Hint (Clear 1 Stable Condition):** Explicitly names 1 of the 5–6 PMHx conditions that is stable/well-controlled and requires no changes.
2. **Clinical Lens Hint:** Names a guideline threshold, renal cutoff, or pharmacokinetic check to apply without naming the drug or fix.
3. **Clinical Nudge:** Directs attention to a specific lab trend, vital sign, or recent medication change/interaction risk.

## 3. Data Schema (Separating Public Puzzle vs. Private Answer Key)

Keep `publicCase` and `privateAnswerKey` strictly separated so inspecting the frontend or downloading the `.html` file never leaks answers.

```json
{
  "puzzleId": "001",
  "title": "RxDaily #001",
  "date": "2026-12-25",
  "setting": "Community Pharmacy",
  "publicCase": {
    "patient": {
      "initials": "M.K.",
      "pronouns": "she/her",
      "age": 74,
      "sex": "Female",
      "location": "Victoria, BC",
      "weightKg": 56,
      "heightCm": 158
    },
    "allergies": [
      { "agent": "TMP-SMX", "reaction": "hives, lip swelling (3 yr ago)" }
    ],
    "chiefComplaint": "Burning with urination x 2 days; dropping off new urgent care Rx and picking up regular refills.",
    "hpi": "3-5 sentence chronological narrative with pertinent positives, negatives, adherence, and OTC/self-care details.",
    "vitals": {
      "bp": "128/76 mmHg (home avg 126/74)",
      "hr": "72 bpm (irregularly irregular)",
      "temp": "36.7 C (oral)",
      "rr": "16 breaths/min",
      "spo2": "98% RA"
    },
    "exam": "Pertinent 1-2 line physical exam findings.",
    "pmhx": [
      { "id": "c1", "name": "Uncomplicated Urinary Tract Infection", "duration": "x 2 days" },
      { "id": "c2", "name": "Chronic Kidney Disease", "duration": "x 5 years" },
      { "id": "c3", "name": "Osteoarthritis (Right Knee)", "duration": "x 6 years" },
      { "id": "c4", "name": "Non-Valvular Atrial Fibrillation", "duration": "x 4 years" },
      { "id": "c5", "name": "Hypertension", "duration": "x 10 years" },
      { "id": "c6", "name": "Hypothyroidism", "duration": "x 12 years" }
    ],
    "medications": [
      { "id": "m1", "name": "Nitrofurantoin macrocrystals (MacroBID)", "sig": "100 mg PO BID x 5 days", "status": "New Rx Today", "statusType": "new" },
      { "id": "m2", "name": "Apixaban", "sig": "5 mg PO BID", "status": "PTA x 4 yrs", "statusType": "pta" }
    ],
    "labs": [
      { "id": "l1", "name": "SCr", "today": "168 umol/L", "previous": "142 umol/L", "ref": "45-90" },
      { "id": "l2", "name": "CrCl (Cockcroft-Gault)", "today": "23 mL/min", "previous": "27 mL/min", "ref": ">= 60" },
      { "id": "l3", "name": "eGFR", "today": "26 mL/min/1.73m2", "previous": "32 mL/min/1.73m2", "ref": ">= 60" }
    ],
    "diagnostics": "Urine Dipstick (Today): LE (+), Nitrites (+), Blood (trace).",
    "hints": [
      { "id": "h1", "label": "Rule-Out Hint (Clear 1 Stable Condition)", "text": "..." },
      { "id": "h2", "label": "Clinical Lens Hint", "text": "..." },
      { "id": "h3", "label": "Clinical Nudge", "text": "..." }
    ]
  },
  "privateAnswerKey": {
    "dtpCount": 3,
    "dtps": [
      {
        "priority": 1,
        "problem": "Concise DTP summary",
        "recommendation": "Single exact 1-line Canadian first-line drug recommendation (drug, dose, route, frequency, duration)",
        "acceptableAlternatives": [
          "Additional Canadian guideline-recommended first-line 1-line order (same ISMP safety rules; empty [] if only one action applies)"
        ],
        "rationale": "1-2 sentence clinical why referencing patient labs/vitals/guidelines"
      }
    ],
    "stableConditions": ["Hypertension", "Hypothyroidism"],
    "clinicalAudit": {
      "pass1MathAndGuidelines": true,
      "pass2ChartAndDistractors": true,
      "pass3DualIndependentReview": true,
      "reviewer1Verdict": "APPROVED",
      "reviewer2Verdict": "APPROVED",
      "guidelinesChecked": ["Relevant Canadian guidelines / monographs"]
    }
  }
}
```

## 4. Interactive Browser Puzzle UI/UX Specification

### 4.1 Architecture & Portability
- **Single-File Extractable `.html` (or Static Web App):** All HTML, CSS, and JavaScript bundled inline with **zero external CDN or network dependencies** so a downloaded file works 100% offline.
- **Default Light Mode:** Clean, high-contrast Light Mode by default (`data-theme="light"`), with a 1-tap **Dark Mode** toggle in the header.
- **Responsive Design:** Adapts smoothly from narrow iPhone screens (`375px`) to wide desktop monitors (`1280px+`) with zero horizontal overflow.
- **No Native Browser Dialogs:** Never use `alert()`, `confirm()`, or `prompt()`. Use in-page modals and toast notifications.
- **Auto-Save:** Persist timer remaining, started state, theme, clue flags, revealed hints, scratchpad text, and selected confidence tag in `localStorage` keyed by `rxdaily_<puzzleId>_v1` (wrapped in `try/catch`).

### 4.2 Start Pop-Up Overlay (Game Lobby)
- On first open (`hasStarted === false`), blur the underlying chart (`filter: blur(8px); pointer-events: none;`) and display a centered **Start Sprint Pop-Up Modal**:
  - Title & badge: `RxDaily #001` + Care Setting + Date.
  - Clear sprint rules: `10:00 Sprint` • `5–6 Conditions` • `1–3 Core DTPs (Max 3)` • `Simple DTP + 1-Line Rec`.
  - Large primary CTA: **Start 10:00 Puzzle** — dismisses the overlay, unblurs the chart, and immediately starts the 10:00 countdown so users never forget to start the timer.
  - Refresh behavior: If reloaded mid-puzzle (`hasStarted === true`), skip the start overlay and restore saved state (timer paused until resumed).

### 4.3 High-Visibility Sticky Top Bar
- **Prominent 10:00 Timer:** Large bold monospace readout (`24px`) with Pause/Resume and Reset buttons directly beside it, plus a full-width linear countdown bar along the bottom edge of the header.
  - Color states: Teal (`10:00–03:01`), Amber (`03:00–01:01`), Red (`01:00–00:00`).
- **Pinned Allergy Strip:** High-contrast red allergy pill (`Allergy: TMP-SMX (hives, lip swelling)`) remains visible in the sticky header while scrolling through Meds and Labs.
- **Utility Controls:** **Dark / Light Mode** toggle and **Clear/Reset** button (opens in-page confirmation modal).
- **Mobile Quick-Jump Row (shown `< 960px`):** Compact pill links (`HPI` · `PMHx` · `Meds` · `Labs` · `Notes`) that smooth-scroll to each section without hiding anything behind tabs.

### 4.4 All-In-One Zero-Tab Clinical Chart
Eliminate all tabs so users can cross-reference PMHx, Meds, and Labs simultaneously:
- **Desktop (`>= 960px`) Two-Column Grid:**
  - **Left Column (~62% width — Continuous Mini-EMR Chart):**
    1. **Patient Banner & Chief Complaint** (ID, age/sex, weight/height, CC).
    2. **HPI & Vitals Card** — **expanded by default**, with a **Collapse HPI** toggle in its header so the user can fold the story away after reading.
    3. **Side-by-Side Split Row:** **PMHx (5–6 Conditions)** on the left and **Current Medications** on the right.
    4. **Canadian SI Lab Table** directly underneath (including **CrCl** and pertinent diagnostics/UA).
  - **Right Column (~38% width — Sticky Workspace):**
    1. **Your DTP Scratchpad** (3 slots: `Priority #1`, `Priority #2 (Optional — leave blank if no further DTPs)`, `Priority #3 (Optional — leave blank if no further DTPs)`; simple DTP + 1-line drug rec; **no NESA chips**).
    2. **Confidence Tag Selector (3-Way Toggle):** `🔥 Locked in` · `🤔 50-50` · `💀 Cooked` (included in the copied Discord header).
    3. **Copy Actions (No PNG Result Card):**
       - Primary CTA: **Copy for Discord `||Spoiler||`** (with live `X/3` DTPs entered chip).
       - Secondary CTA: **Copy Plain Text**.
    4. **Clinical Hints Card:** 3 click-to-reveal non-spoiler hint boxes with `0 / 3 Used` counter.

### 4.5 Interactive Clue-Marking & Discord Copy Format
- **PMHx Tap-to-Flag:** Clicking any condition row cycles `Neutral → Suspect (amber) → Stable (dimmed + strikethrough)` for personal scratch work only.
- **Meds & Labs Tap-to-Highlight:** Clicking any medication card or lab row toggles a soft amber highlight.
- **No Triage Strip in Copied Output:** Do **not** include the PMHx triage emoji strip when copying to Discord, so other players receive zero hints about how many conditions were flagged.
- **Copied Discord Output Format:**

```text
💊 **RxDaily #001** | ⏱️ 07:42 | 💡 0/3 Hints | 🔥 Locked in
||1. DTP: ...
   Rec: ...
2. DTP: ...
   Rec: ...||
```

## 5. Discord Chat Drop & On-Demand Answer Key Formats

### 5.1 Daily 6:00 AM Discord Chat Drop (Copy-Pasteable)
Use bold headers, a monospace code block for Canadian SI labs (including **CrCl**), and Discord `||spoiler||` tags for hints:

```markdown
# 💊 RxDaily #001 — Community Pharmacy (Dec 25, 2026)
**Goal:** 10-min sprint | **1–3 core pharmacotherapy DTPs (max 3)** + 1-line drug recs

**ID:** M.K. (she/her), 74 yo F | Victoria, BC | 56 kg, 158 cm
**Allergy:** TMP-SMX (hives, lip swelling — 3 yr ago)
**CC:** [1-2 line chief complaint]

**HPI:** [3-5 sentence narrative]

**PMHx (6):**
1. [Condition 1]
2. [Condition 2]
3. [Condition 3]
4. [Condition 4]
5. [Condition 5]
6. [Condition 6]

**Current Meds:**
1. [Drug, dose, route, frequency, duration/status — NO indication]

**Vitals:** BP ... | HR ... | T ... | RR ... | SpO2 ...
**Exam:** [1-2 lines]

**Canadian SI Labs:**
Parameter        | Today            | Prior            | Ref
-----------------|------------------|------------------|---------
SCr              | 168 umol/L       | 142 umol/L       | 45-90
CrCl             | 23 mL/min        | 27 mL/min        | >= 60
eGFR             | 26 mL/min/1.73m2 | 32 mL/min/1.73m2 | >= 60

**Optional Hints (click to reveal):**
- Rule-Out: ||[Stable condition hint]||
- Clinical Lens: ||[Guideline/criteria check hint]||
- Clinical Nudge: ||[Trend/interaction hint]||
```

### 5.2 On-Demand Discord Answer Key Format
Triggered manually when the group is ready (e.g., `"Reveal #001 key"`):

```markdown
# ✅ RxDaily #001 — Answer Key (3 DTPs)
||
**Priority #1:** [Concise DTP]
**Rec:** [Exact Canadian first-line drug, dose, route, frequency, duration]
**Also Acceptable:**
- [Additional Canadian first-line equivalent order, if any]
*Why:* [1-2 sentence patient-specific clinical rationale]

**Priority #2:** ...
**Priority #3:** ...

**Stable / No Change Needed:** [List stable distractor conditions]
||
```

## 6. Deployment & Automation Architecture (Solving iPhone + Discord)

> **Platform Note (iPhone + Discord `.html` Limitation):**
> Uploading a raw `.html` file to Discord works cleanly on **Mac/Windows** (download → double-click → opens in browser). On **iPhone**, Discord and the Apple Files app preview local `.html` files as static text and block JavaScript.

### Recommended Production Pipeline (for Antigravity / External Hosting)
1. **Static Web Hosting (Best for iPhone Friends):**
   - Host the web app on a free static host (**GitHub Pages**, **Netlify**, **Cloudflare Pages**, or **Vercel**) where each day lives at a clean URL like `https://rxdaily.example.com/puzzles/001`.
   - Tapping the link in Discord on iPhone opens natively in **iOS Safari** with full interactivity and `localStorage`.
2. **6:00 AM Pacific Automation (Cron / GitHub Actions / Bot):**
   - Scheduled job runs daily at `06:00 America/Vancouver`.
   - Rolls DTP count (`70%` 3 DTPs, `20%` 2 DTPs, `10%` 1 DTP) and calls an LLM using the Section 2 clinical rules + Section 3 JSON schema to generate `publicCase` and `privateAnswerKey`.
   - Publishes `publicCase` to the static site and posts the formatted Section 5.1 Discord chat drop + clickable puzzle URL via a **Discord Webhook** (keeping `privateAnswerKey` behind an on-demand `/reveal` command).

## 7. Ready-to-Paste Master Build Prompt (for Antigravity)

Copy and paste the prompt below directly into Antigravity along with this blueprint file:

```text
Build the RxDaily 10-minute pharmacy DTP puzzle web application strictly following `rxdaily_blueprint.md`.

Requirements:
1. Architecture & Theme: Build a clean, zero-dependency single-file HTML/CSS/JS template (plus a reusable JSON data loader for `publicCase` objects) that works offline as an extractable `.html` file AND deploys cleanly as a static site for iPhone Safari via Discord links. Default to Light Mode with a Dark Mode toggle in the header.
2. Start Lobby Modal: Blur the chart on initial load and show a centered Start Pop-Up ("Start 10:00 Puzzle") so the 10-minute timer starts only when the user clicks Start.
3. Sticky Top Bar: Prominent large monospace 10:00 countdown timer (Pause/Reset + color-shifting progress bar), pinned red Allergy badge always visible while scrolling, Dark/Light toggle, and Clear/Reset modal.
4. All-In-One Zero-Tab Chart: Show Patient Banner, collapsible HPI & Vitals (open by default), side-by-side PMHx (5-6 conditions) and Medications on desktop, and Canadian SI Lab table (including CrCl directly in the table, unflagged) below—paired with a sticky right workspace. On mobile, stack vertically with sticky quick-jump anchor pills.
5. Scratchpad & Sharing: 3 DTP slots (Priority #1, Priority #2 Optional, Priority #3 Optional — leave blank if no further DTPs) for simple DTP + 1-line drug rec. Add a 3-way Confidence Tag selector (🔥 Locked in / 🤔 50-50 / 💀 Cooked) and two copy buttons: Copy for Discord ||Spoiler|| (primary, with live X/3 badge) and Copy Plain Text. Do NOT include any triage emoji strip in the copied output (it spoils clues), and do NOT include a PNG result card.
6. Interactive Clues & Hints: Tap PMHx rows to cycle Neutral -> Suspect (amber) -> Stable (strikethrough) for local scratch work; tap Meds and Lab rows to highlight. Include 3 click-to-reveal non-spoiler hints (Rule-Out, Clinical Lens, Clinical Nudge). Auto-save all state to localStorage with try/catch.
7. Case Rules: Randomized PY1-PY3 conditions, 5-6 PMHx conditions, variable core pharmacotherapy DTP count (70% 3 DTPs, 20% 2 DTPs, 10% 1 DTP). Strictly NO answers in the frontend, NO automated grading, NO CrCl calculator, and NO NESA chips.
```