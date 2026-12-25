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
  if (caseData.privateAnswerKey) {
    fail(`Case ${puzzleId}: privateAnswerKey must NOT be inside data/cases/${puzzleId}.json`);
  }

  // Structural clinical rules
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
  if (!Array.isArray(c.medications) || c.medications.length < 3) {
    fail(`Case ${puzzleId}: expected at least 3 medications`);
  }

  // Labs: Canadian SI only + CrCl required + no H/L flags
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

    if (/privateAnswerKey|dtpCount|answer-keys\/|Reveal #/i.test(html)) {
      fail(`_site/puzzles/rxdaily-${puzzleId}/index.html: contains forbidden answer-key reference`);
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

  // ISMP Canada checks on recommendations
  for (const d of k.dtps) {
    const rec = String(d.recommendation || "");
    if (/\bD\/C\b/i.test(rec)) fail(`Key ${puzzleId} Priority #${d.priority}: ISMP error-prone abbreviation "D/C" (use "Discontinue")`);
    if (/\bQD\b|\bQOD\b/i.test(rec)) fail(`Key ${puzzleId} Priority #${d.priority}: ISMP error-prone abbreviation QD/QOD`);
    if (/\b\d+\.0+\s*(?:mg|mcg|g|mL|units|L)\b/i.test(rec)) fail(`Key ${puzzleId} Priority #${d.priority}: trailing zero detected in "${rec}"`);
    if (/\b\d+\s*U\b/.test(rec)) fail(`Key ${puzzleId} Priority #${d.priority}: use "units" instead of "U" in "${rec}"`);
    if (/\bOR\b/.test(rec)) fail(`Key ${puzzleId} Priority #${d.priority}: avoid "OR" alternatives in primary recommendation`);
    if (/\b\d+\s*[-–]\s*\d+\s*(?:mg|mcg|g|mL|units)\b/i.test(rec)) {
      fail(`Key ${puzzleId} Priority #${d.priority}: avoid dosing ranges in primary recommendation ("${rec}")`);
    }

    // Zero-spoiler check: answer strings must not leak into puzzle HTML
    if (fs.existsSync(puzzleHtmlPath)) {
      const html = fs.readFileSync(puzzleHtmlPath, "utf8");
      if (rec.length >= 16 && html.includes(rec)) {
        fail(`_site/puzzles/rxdaily-${puzzleId}/index.html: SPOILER LEAK — recommendation found in puzzle HTML!`);
      }
      const rat = String(d.rationale || "");
      if (rat.length >= 20 && html.includes(rat)) {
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

  if (!fs.existsSync(hubPath)) {
    fail("Missing _site/index.html");
  } else {
    const hubHtml = fs.readFileSync(hubPath, "utf8");
    checkNoExternalDeps("_site/index.html", hubHtml);
    if (/answer-keys\/|privateAnswerKey|dtpCount/i.test(hubHtml)) {
      fail("_site/index.html: must not link to answer-keys or expose dtpCount");
    }
  }

  for (const [label, p] of [["puzzles.json", rootManifestPath], ["_site/puzzles.json", siteManifestPath]]) {
    if (!fs.existsSync(p)) {
      fail(`Missing ${label}`);
    } else {
      const mStr = fs.readFileSync(p, "utf8");
      if (/answer-keys\/|privateAnswerKey|dtpCount/i.test(mStr)) {
        fail(`${label}: must not contain answer key fields or dtpCount`);
      }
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

  console.log(`Validation PASSED for ${files.length} puzzle(s): zero spoilers, Canadian SI/CrCl verified, ISMP Canada compliant, _site/ ready.`);
}

main();
