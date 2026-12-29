#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SITE_DIR = path.join(ROOT, "_site");

const errors = [];
const warnings = [];

function fail(msg) {
  errors.push(msg);
}

function warn(msg) {
  warnings.push(msg);
}

function checkNoExternalDeps(filePath, html) {
  if (/<script[^>]+src\s*=\s*["']https?:\/\//i.test(html)) {
    fail(`${filePath}: contains external <script src="http..."> dependency`);
  }
  if (/<link[^>]+href\s*=\s*["']https?:\/\//i.test(html)) {
    fail(`${filePath}: contains external <link href="http..."> dependency`);
  }
  if (/\b(?:alert|confirm|prompt)\s*\(/.test(html)) {
    fail(`${filePath}: uses forbidden native dialog (alert/confirm/prompt)`);
  }
}

function parseFirstNumber(str) {
  const m = String(str || "").match(/-?\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : null;
}

function computeCkdEpi2021Egfr(scrUmol, age, sex) {
  const scrMgDl = scrUmol / 88.4;
  const isFemale = /^f/i.test(String(sex || ""));
  const kappa = isFemale ? 0.7 : 0.9;
  const alpha = isFemale ? -0.241 : -0.302;
  const sexFactor = isFemale ? 1.012 : 1.0;
  return (
    142 *
    Math.pow(Math.min(scrMgDl / kappa, 1), alpha) *
    Math.pow(Math.max(scrMgDl / kappa, 1), -1.2) *
    Math.pow(0.9938, age) *
    sexFactor
  );
}

function computeCockcroftGaultCandidates(scrUmol, age, sex, weightKg, heightCm) {
  const isFemale = /^f/i.test(String(sex || ""));
  const factor = isFemale ? 1.04 : 1.23; // Equivalent to (88.4/72) * (0.85 if F else 1.0)
  const calc = (wt) => ((140 - age) * wt * factor) / scrUmol;

  const ibwKg = (isFemale ? 45.5 : 50) + 0.9055 * (heightCm - 152.4);
  const adjBwKg = ibwKg + 0.4 * (weightKg - ibwKg);
  const bmi = weightKg / Math.pow(heightCm / 100, 2);

  // Standard pharmacy Cockcroft-Gault weight selection:
  // - Underweight (ABW < IBW): use ABW
  // - Obese (ABW >= 1.2 * IBW or BMI >= 30): use AdjBW (or IBW)
  // - Normal / mild overweight: use ABW or IBW
  if (weightKg < ibwKg) {
    return { candidates: [calc(weightKg)], label: `ABW=${calc(weightKg).toFixed(1)}` };
  }
  if (weightKg >= 1.2 * ibwKg || bmi >= 30) {
    return {
      candidates: [calc(adjBwKg), calc(ibwKg)],
      label: `AdjBW=${calc(adjBwKg).toFixed(1)} or IBW=${calc(ibwKg).toFixed(1)}`
    };
  }
  return {
    candidates: [calc(weightKg), calc(ibwKg)],
    label: `ABW=${calc(weightKg).toFixed(1)} or IBW=${calc(ibwKg).toFixed(1)}`
  };
}

function validateOrderIsmp(label, text) {
  const rec = String(text || "").trim();
  if (!rec) {
    fail(`${label}: recommendation text cannot be empty`);
    return;
  }
  if (/\bD\/C\b/i.test(rec)) fail(`${label}: ISMP error-prone abbreviation "D/C" (use "Discontinue")`);
  if (/\bQD\b|\bQOD\b/i.test(rec)) fail(`${label}: ISMP error-prone abbreviation QD/QOD`);
  if (/\b\d+\.0+\s*(?:mg|mcg|g|mL|units|L)\b/i.test(rec)) fail(`${label}: trailing zero detected in "${rec}"`);
  if (/\b\d+\s*U\b/.test(rec)) fail(`${label}: use "units" instead of "U" in "${rec}"`);
  if (/\bOR\b/.test(rec)) fail(`${label}: avoid "OR" inside a single recommendation ("${rec}")`);
  if (/\b\d+\s*[-–]\s*\d+\s*(?:mg|mcg|g|mL|units)\b/i.test(rec)) {
    fail(`${label}: avoid dosing ranges in recommendation ("${rec}")`);
  }
}

function validateCaseAndKey(puzzleId) {
  const casePath = path.join(ROOT, "data", "cases", `${puzzleId}.json`);
  const keyPath = path.join(ROOT, "data", "keys", `${puzzleId}.json`);
  const puzzleHtmlPath = path.join(SITE_DIR, "puzzles", `rxdaily-${puzzleId}`, "index.html");
  const keyWebPath = path.join(SITE_DIR, "answer-keys", `reveal-${puzzleId}`, "index.html");
  const keyMdPath = path.join(ROOT, "Answer Key", `Reveal #${puzzleId}.md`);

  const caseData = JSON.parse(fs.readFileSync(casePath, "utf8"));
  const c = caseData.publicCase;

  if (!c) {
    fail(`Case ${puzzleId}: missing publicCase`);
    return;
  }
  if (caseData.privateAnswerKey || caseData.clinicalAudit) {
    fail(`Case ${puzzleId}: privateAnswerKey/clinicalAudit must NOT be inside data/cases/${puzzleId}.json`);
  }

  // Structural clinical rules: 5–6 PMHx strictly within PY1–PY3 pool
  if (!Array.isArray(c.pmhx) || c.pmhx.length < 5 || c.pmhx.length > 6) {
    fail(`Case ${puzzleId}: pmhx must have 5 to 6 conditions (found ${c.pmhx?.length || 0})`);
  } else {
    const PY1_PY3_POOL = [
      // PY1 ID, DERM, MSK, HEME, HEENT
      /\b(?:cap|community[- ]acquired pneumonia|vulvovaginal candidiasis|vvc|urinary tract infection|uti|clostridioides difficile|c\.?\s*difficile|cdi)\b/i,
      /\b(?:acne|lice|scabies|impetigo|cellulitis|bite wound|rosacea|psoriasis|onychomycosis|dermatitis)\b/i,
      /\b(?:neck pain|back pain|sports injur|osteoarthritis|gout|bone.{0,8}joint infection|osteomyelitis|septic arthritis|rheumatoid arthritis)\b/i,
      /\b(?:iron deficiency anemia|vte|deep vein thrombosis|dvt|pulmonary embolism|drug[- ]associated bleeding|heparin[- ]induced thrombocytopenia|hit)\b/i,
      /\b(?:sinusitis|allergic rhinitis|pharyngitis|oral candidiasis|otitis media|otitis externa|glaucoma|conjunctivitis|blepharitis|dry eye)\b/i,
      // PY2 RESP, CV, NEPHRO, ENDO, NEURO
      /\b(?:asthma|influenza|pertussis|croup|bronchitis|copd|hospital[- ]acquired pneumonia|hap|cystic fibrosis)\b/i,
      /\b(?:hypertension|hyponatremia|hypernatremia|sodium|dyslipidemia|heart failure|hfref|hfpef|acs|angina|myocardial infarction|atrial fibrillation|pericarditis)\b/i,
      /\b(?:chronic kidney disease|ckd|acute kidney injury|aki|ckd[- ]mbd|hypophosphatemia|hypercalcemia|metabolic acidosis)\b/i,
      /\b(?:hypothyroidism|hyperthyroidism|thyroid|osteoporosis|adrenal|addison|cushing|diabetes mellitus|diabetic nephropathy)\b/i,
      /\b(?:insomnia|epilepsy|seizure|chronic pain|acute pain|migraine|stroke|parkinson|multiple sclerosis|dementia|alzheimer)\b/i,
      // PY3 PSYC, GI, ONC
      /\b(?:major depressive|depression|anxiety|schizophrenia|bipolar|adhd|alcohol use disorder|opioid use disorder)\b/i,
      /\b(?:diarrhea|constipation|nausea|vomiting|peptic ulcer|pud|h\.?\s*pylori|gerd|gastroesophageal reflux|herpes labialis|aphthous ulcer|portal htn|portal hypertension|ascites|hepatic encephalopathy|spontaneous bacterial peritonitis|sbp|gi bleed|ibd|ulcerative colitis|crohn|hemorrhoids|irritable bowel|ibs)\b/i,
      /\b(?:febrile neutropenia|cinv|mucositis|thrombocytopenia|palliative|cancer|oncology)\b/i
    ];
    for (const item of c.pmhx) {
      const name = String(item.name || "");
      const matched = PY1_PY3_POOL.some((re) => re.test(name));
      if (!matched) {
        fail(`Case ${puzzleId}: PMHx "${name}" is NOT in the allowed PY1–PY3 condition pool (docs/BLUEPRINT.md Section 2.3)`);
      }
    }
  }

  if (!Array.isArray(c.hints) || c.hints.length !== 3) {
    fail(`Case ${puzzleId}: must have exactly 3 non-spoiler hints`);
  }

  // Medications: PRN-only indication guard
  if (!Array.isArray(c.medications) || c.medications.length < 3) {
    fail(`Case ${puzzleId}: expected at least 3 medications`);
  } else {
    const scheduledIndicationRe = /\bfor\s+(?:pain|joint|knee|hip|back|blood pressure|hypertension|bp|diabetes|glucose|asthma|copd|gerd|heartburn|reflux|sleep|insomnia|anxiety|depression|infection|cellulitis|uti|allergy|rhinitis|gout|cholesterol|lipids|migraine|seizure|vte|clot|symptom|wheez|cough|plaque|dry eye|rash|itch|nausea|constipation|diarrhea|headache|fever|edema|heart failure|afib|atrial fibrillation)\b/i;
    for (const m of c.medications) {
      const sig = String(m.sig || "");
      const status = String(m.status || "");
      const isPrn = m.statusType === "prn" || /\bPRN\b|\bas needed\b/i.test(sig) || /\bPRN\b/i.test(status);
      if (isPrn) {
        if (!/\bfor\s+\S+/i.test(sig)) {
          fail(`Case ${puzzleId}: PRN medication "${m.name}" must include an indication in sig (e.g., "PRN for ..."): "${sig}"`);
        }
      } else if (scheduledIndicationRe.test(sig)) {
        fail(`Case ${puzzleId}: scheduled (non-PRN) medication "${m.name}" must NOT include an indication in sig: "${sig}"`);
      }
    }
  }

  // Labs: Canadian SI only + CrCl required + no H/L flags + prior timeframes + renal math verification
  if (!Array.isArray(c.labs) || c.labs.length === 0) {
    fail(`Case ${puzzleId}: missing labs array`);
  } else {
    const hasCrCl = c.labs.some(
      (l) => /crcl/i.test(l.name) && /mL\/min/i.test(String(l.today))
    );
    if (!hasCrCl) {
      fail(`Case ${puzzleId}: lab table must include CrCl in mL/min`);
    }

    for (const l of c.labs) {
      const combined = `${l.name} ${l.today} ${l.previous || ""} ${l.ref || ""}`;
      if (/\b(?:mg\/dL|mEq\/L)\b/i.test(combined)) {
        fail(`Case ${puzzleId}: US unit detected in lab "${l.name}" (${combined})`);
      }
      if (/\([HL]\)|\s+[HL]\s*$/.test(String(l.today))) {
        fail(`Case ${puzzleId}: abnormality flag H/L detected in lab "${l.name}": "${l.today}"`);
      }
      const prevStr = String(l.previous || "").trim();
      if (prevStr && prevStr !== "—" && prevStr !== "-" && !/\([^)]*(?:ago|yesterday|admission|baseline|day\s*\d+|wk|mo|yr|hr|min|20\d\d)[^)]*\)/i.test(prevStr)) {
        fail(`Case ${puzzleId}: prior lab "${l.name}" must include when it was taken (e.g., "(3 mo ago)"): "${prevStr}"`);
      }
    }

    // Mechanical Renal Math Verification (Cockcroft-Gault CrCl & CKD-EPI 2021 eGFR)
    const p = c.patient || {};
    const scrRow = c.labs.find((l) => /^scr\b|^serum creatinine/i.test(String(l.name || "")));
    const crclRow = c.labs.find((l) => /crcl/i.test(String(l.name || "")));
    const egfrRow = c.labs.find((l) => /^egfr\b/i.test(String(l.name || "")));

    if (p.age && p.sex && p.weightKg && p.heightCm && scrRow) {
      for (const [period, field] of [["today", "today"], ["previous", "previous"]]) {
        const scrVal = parseFirstNumber(scrRow[field]);
        if (!scrVal) continue;

        if (crclRow) {
          const repCrcl = parseFirstNumber(crclRow[field]);
          if (repCrcl !== null) {
            const { candidates, label } = computeCockcroftGaultCandidates(
              scrVal,
              Number(p.age),
              p.sex,
              Number(p.weightKg),
              Number(p.heightCm)
            );
            const ok = candidates.some((expected) => Math.abs(repCrcl - expected) <= 2.5);
            if (!ok) {
              fail(`Case ${puzzleId} (${period}): reported CrCl ${repCrcl} mL/min does not match Cockcroft-Gault (${label}) for SCr ${scrVal} umol/L`);
            }
          }
        }

        if (egfrRow) {
          const repEgfr = parseFirstNumber(egfrRow[field]);
          if (repEgfr !== null) {
            const expectedEgfr = computeCkdEpi2021Egfr(scrVal, Number(p.age), p.sex);
            if (Math.abs(repEgfr - expectedEgfr) > 2.5) {
              fail(`Case ${puzzleId} (${period}): reported eGFR ${repEgfr} does not match CKD-EPI 2021 (${expectedEgfr.toFixed(1)}) for SCr ${scrVal} umol/L`);
            }
          }
        }
      }
    }
  }

  // Check entire publicCase string for US units
  const publicStr = JSON.stringify(c);
  if (/\b(?:mg\/dL|mEq\/L)\b/i.test(publicStr)) {
    fail(`Case ${puzzleId}: US units (mg/dL or mEq/L) found in publicCase`);
  }

  // Check generated puzzle HTML inside _site/
  if (!fs.existsSync(puzzleHtmlPath)) {
    fail(`Case ${puzzleId}: missing rendered file ${puzzleHtmlPath}`);
  } else {
    const html = fs.readFileSync(puzzleHtmlPath, "utf8");
    checkNoExternalDeps(`_site/puzzles/rxdaily-${puzzleId}/index.html`, html);

    if (/privateAnswerKey|dtpCount|clinicalAudit|acceptableAlternatives|answer-keys\/|Reveal #/i.test(html)) {
      fail(`_site/puzzles/rxdaily-${puzzleId}/index.html: contains forbidden answer-key or audit reference`);
    }
    if (/\bNESA\b/.test(html)) {
      fail(`_site/puzzles/rxdaily-${puzzleId}/index.html: must not contain NESA labels`);
    }
  }

  // Validate private answer key
  if (!fs.existsSync(keyPath)) {
    fail(`Case ${puzzleId}: missing matching key file data/keys/${puzzleId}.json`);
    return;
  }

  const keyData = JSON.parse(fs.readFileSync(keyPath, "utf8"));
  const k = keyData.privateAnswerKey;
  if (!k || ![1, 2, 3].includes(k.dtpCount) || !Array.isArray(k.dtps) || k.dtps.length !== k.dtpCount) {
    fail(`Key ${puzzleId}: dtpCount must be 1-3 and match dtps.length`);
    return;
  }

  // Dual-Reviewer Clinical Audit Sign-Off Gate
  const audit = k.clinicalAudit;
  if (!audit || typeof audit !== "object") {
    fail(`Key ${puzzleId}: missing clinicalAudit sign-off object (complete docs/CLINICAL_AUDIT_CHECKLIST.md first)`);
  } else {
    if (audit.pass1MathAndGuidelines !== true) fail(`Key ${puzzleId}: clinicalAudit.pass1MathAndGuidelines must be true`);
    if (audit.pass2ChartAndDistractors !== true) fail(`Key ${puzzleId}: clinicalAudit.pass2ChartAndDistractors must be true`);
    if (audit.pass3DualIndependentReview !== true) fail(`Key ${puzzleId}: clinicalAudit.pass3DualIndependentReview must be true`);
    if (audit.reviewer1Verdict !== "APPROVED") fail(`Key ${puzzleId}: clinicalAudit.reviewer1Verdict must be "APPROVED"`);
    if (audit.reviewer2Verdict !== "APPROVED") fail(`Key ${puzzleId}: clinicalAudit.reviewer2Verdict must be "APPROVED"`);
    if (!Array.isArray(audit.guidelinesChecked) || audit.guidelinesChecked.length === 0) {
      fail(`Key ${puzzleId}: clinicalAudit.guidelinesChecked must list at least one verified Canadian guideline/reference`);
    }
  }

  const puzzleHtml = fs.existsSync(puzzleHtmlPath) ? fs.readFileSync(puzzleHtmlPath, "utf8") : "";

  // ISMP Canada + Schema + Zero-Spoiler checks on primary recommendation AND acceptableAlternatives
  for (const d of k.dtps) {
    const rec = String(d.recommendation || "");
    validateOrderIsmp(`Key ${puzzleId} Priority #${d.priority} rec`, rec);

    if (!Array.isArray(d.acceptableAlternatives)) {
      fail(`Key ${puzzleId} Priority #${d.priority}: acceptableAlternatives must be an array (use [] if none)`);
    } else {
      d.acceptableAlternatives.forEach((alt, idx) => {
        validateOrderIsmp(`Key ${puzzleId} Priority #${d.priority} acceptableAlternatives[${idx}]`, alt);
        if (puzzleHtml && String(alt).length >= 16 && puzzleHtml.includes(String(alt))) {
          fail(`_site/puzzles/rxdaily-${puzzleId}/index.html: SPOILER LEAK — acceptableAlternative found in puzzle HTML!`);
        }
      });
    }

    if (puzzleHtml) {
      if (rec.length >= 16 && puzzleHtml.includes(rec)) {
        fail(`_site/puzzles/rxdaily-${puzzleId}/index.html: SPOILER LEAK — recommendation found in puzzle HTML!`);
      }
      const rat = String(d.rationale || "");
      if (rat.length >= 20 && puzzleHtml.includes(rat)) {
        fail(`_site/puzzles/rxdaily-${puzzleId}/index.html: SPOILER LEAK — rationale found in puzzle HTML!`);
      }
    }
  }

  // Verify answer key artifacts exist and are offline-safe
  if (!fs.existsSync(keyMdPath)) {
    fail(`Key ${puzzleId}: missing Markdown file Answer Key/Reveal #${puzzleId}.md`);
  }
  if (!fs.existsSync(keyWebPath)) {
    fail(`Key ${puzzleId}: missing web page _site/answer-keys/reveal-${puzzleId}/index.html`);
  } else {
    checkNoExternalDeps(`_site/answer-keys/reveal-${puzzleId}/index.html`, fs.readFileSync(keyWebPath, "utf8"));
  }
}

function validateHubAndManifest() {
  const hubPath = path.join(SITE_DIR, "index.html");
  const rootManifestPath = path.join(ROOT, "puzzles.json");
  const siteManifestPath = path.join(SITE_DIR, "puzzles.json");

  let latestId = null;
  let latestExplicitlyUnlocked = false;

  for (const [label, p] of [["puzzles.json", rootManifestPath], ["_site/puzzles.json", siteManifestPath]]) {
    if (!fs.existsSync(p)) {
      fail(`Missing ${label}`);
    } else {
      const mStr = fs.readFileSync(p, "utf8");
      if (/privateAnswerKey|dtpCount|clinicalAudit|acceptableAlternatives/i.test(mStr)) {
        fail(`${label}: must not contain private answer key or audit fields`);
      }
      const arr = JSON.parse(mStr);
      if (Array.isArray(arr) && arr.length > 0) {
        const newest = arr[0];
        latestId = newest.puzzleId;
        const newestKeyPath = path.join(ROOT, "data", "keys", `${newest.puzzleId}.json`);
        if (fs.existsSync(newestKeyPath)) {
          const newestKeyData = JSON.parse(fs.readFileSync(newestKeyPath, "utf8"));
          latestExplicitlyUnlocked = newestKeyData.unlockAnswerKeyOnHub === true;
        }
        if (newest.answerKeyPath && !latestExplicitlyUnlocked) {
          fail(`${label}: newest/today's case (#${newest.puzzleId}) must NOT expose answerKeyPath unless unlockAnswerKeyOnHub is true`);
        }
        for (const item of arr) {
          if (item.answerKeyPath) {
            const expectedKeyFile = path.join(SITE_DIR, "answer-keys", `reveal-${item.puzzleId}`, "index.html");
            if (!fs.existsSync(expectedKeyFile)) {
              fail(`${label}: answerKeyPath for #${item.puzzleId} points to missing file ${expectedKeyFile}`);
            }
          }
        }
      }
    }
  }

  if (!fs.existsSync(hubPath)) {
    fail("Missing _site/index.html");
  } else {
    const hubHtml = fs.readFileSync(hubPath, "utf8");
    checkNoExternalDeps("_site/index.html", hubHtml);
    if (/privateAnswerKey|dtpCount|clinicalAudit|acceptableAlternatives/i.test(hubHtml)) {
      fail("_site/index.html: must not expose private answer key fields or dtpCount");
    }
    if (latestId && !latestExplicitlyUnlocked && new RegExp(`reveal-${latestId}`, "i").test(hubHtml)) {
      fail(`_site/index.html: must NOT expose Answer Key link (reveal-${latestId}) for newest/today's case unless unlockAnswerKeyOnHub is true`);
    }
  }

  // Ensure data/keys is never copied into _site/
  if (fs.existsSync(path.join(SITE_DIR, "data"))) {
    fail("_site/data must NOT exist (keep private data out of published Pages bundle)");
  }
}

function main() {
  const casesDir = path.join(ROOT, "data", "cases");
  const files = fs.readdirSync(casesDir).filter((f) => f.endsWith(".json")).sort();
  if (files.length === 0) {
    fail("No case files found in data/cases/");
  }

  for (const f of files) {
    const id = path.basename(f, ".json");
    validateCaseAndKey(id);
  }
  validateHubAndManifest();

  if (warnings.length) {
    console.warn("Warnings:");
    warnings.forEach((w) => console.warn(`  - ${w}`));
  }

  if (errors.length) {
    console.error(`Validation FAILED with ${errors.length} error(s):`);
    errors.forEach((e) => console.error(`  ✗ ${e}`));
    process.exit(1);
  }

  console.log(`Validation PASSED for ${files.length} case(s): zero spoilers, renal math & Canadian SI/CrCl verified, PRN-only indications enforced, ISMP Canada & dual-reviewer audit compliant, _site/ ready.`);
}

main();
