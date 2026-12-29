#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const CASES_DIR = path.join(ROOT, "data", "cases");
const KEYS_DIR = path.join(ROOT, "data", "keys");
const TEMPLATES_DIR = path.join(ROOT, "templates");
const ANSWER_KEY_MD_DIR = path.join(ROOT, "Answer Key");

const SITE_DIR = path.join(ROOT, "_site");
const SITE_PUZZLES_DIR = path.join(SITE_DIR, "puzzles");
const SITE_KEYS_DIR = path.join(SITE_DIR, "answer-keys");

// Preserve legacy root paths shared before moving puzzles under /puzzles/
const LEGACY_REDIRECT_IDS = new Set(["001", "002"]);

// Option 1 toggle: show spoiler-shielded Answer Key pill on Hub for previous cases only (never the newest case)
const SHOW_PAST_ANSWER_KEYS_ON_HUB = true;

function safeJsonForScript(obj) {
  return JSON.stringify(obj)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatDiscordAnswerKey(meta, privateAnswerKey) {
  const dtpWord = privateAnswerKey.dtpCount === 1 ? "DTP" : "DTPs";
  const blocks = privateAnswerKey.dtps.map((d) => {
    const lines = [
      `**Priority #${d.priority}:** ${d.problem}`,
      `**Rec:** ${d.recommendation}`
    ];
    if (Array.isArray(d.acceptableAlternatives) && d.acceptableAlternatives.length > 0) {
      lines.push(`**Also Acceptable:**`);
      for (const alt of d.acceptableAlternatives) {
        lines.push(`- ${alt}`);
      }
    }
    lines.push(`*Why:* ${d.rationale}`);
    return lines.join("\n");
  });

  const stableList = (privateAnswerKey.stableConditions || []).join(", ");

  return [
    `# ✅ ${meta.title} — Answer Key (${privateAnswerKey.dtpCount} ${dtpWord})`,
    "||",
    blocks.join("\n\n"),
    "",
    `**Stable / No Change Needed:** ${stableList}`,
    "||"
  ].join("\n");
}

function buildRedirectHtml(targetRelUrl, title) {
  const safeTarget = escapeHtml(targetRelUrl);
  const safeTitle = escapeHtml(title);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="refresh" content="0; url=${safeTarget}">
  <link rel="canonical" href="${safeTarget}">
  <title>Redirecting to ${safeTitle}</title>
</head>
<body>
  <p>Redirecting to <a href="${safeTarget}">${safeTitle}</a>…</p>
  <script>location.replace(${JSON.stringify(targetRelUrl)});</script>
</body>
</html>
`;
}

function build() {
  const puzzleTpl = fs.readFileSync(path.join(TEMPLATES_DIR, "puzzle.html"), "utf8");
  const hubTpl = fs.readFileSync(path.join(TEMPLATES_DIR, "hub.html"), "utf8");
  const keyTpl = fs.readFileSync(path.join(TEMPLATES_DIR, "answer-key.html"), "utf8");

  if (!fs.existsSync(CASES_DIR)) {
    throw new Error(`Cases directory not found: ${CASES_DIR}`);
  }

  // Clean _site output directory on every build
  fs.rmSync(SITE_DIR, { recursive: true, force: true });
  fs.mkdirSync(SITE_PUZZLES_DIR, { recursive: true });
  fs.mkdirSync(SITE_KEYS_DIR, { recursive: true });
  fs.mkdirSync(ANSWER_KEY_MD_DIR, { recursive: true });
  fs.writeFileSync(path.join(SITE_DIR, ".nojekyll"), "", "utf8");

  const caseFiles = fs.readdirSync(CASES_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort((a, b) => Number(path.basename(a, ".json")) - Number(path.basename(b, ".json")));

  const latestPuzzleId = caseFiles.length
    ? String(path.basename(caseFiles[caseFiles.length - 1], ".json")).padStart(3, "0")
    : null;

  const manifest = [];

  for (const file of caseFiles) {
    const raw = JSON.parse(fs.readFileSync(path.join(CASES_DIR, file), "utf8"));
    const puzzleId = String(raw.puzzleId).padStart(3, "0");
    const slug = `rxdaily-${puzzleId}`;

    // Strictly isolate public fields only
    const publicPayload = {
      puzzleId,
      title: raw.title,
      date: raw.date,
      setting: raw.setting,
      publicCase: raw.publicCase
    };

    const puzzleDir = path.join(SITE_PUZZLES_DIR, slug);
    fs.mkdirSync(puzzleDir, { recursive: true });

    const pageTitle = `${raw.title} • ${raw.setting}`;
    const metaDesc = `${raw.title} (${raw.setting}) — 10-minute Canadian pharmacy DTP sprint case.`;

    const puzzleHtml = puzzleTpl
      .replaceAll("{{PAGE_TITLE}}", escapeHtml(pageTitle))
      .replaceAll("{{META_DESCRIPTION}}", escapeHtml(metaDesc))
      .replace("{{PUBLIC_CASE_JSON}}", safeJsonForScript(publicPayload));

    fs.writeFileSync(path.join(puzzleDir, "index.html"), puzzleHtml, "utf8");

    if (LEGACY_REDIRECT_IDS.has(puzzleId)) {
      const legacyDir = path.join(SITE_DIR, slug);
      fs.mkdirSync(legacyDir, { recursive: true });
      fs.writeFileSync(
        path.join(legacyDir, "index.html"),
        buildRedirectHtml(`../puzzles/${slug}/`, raw.title),
        "utf8"
      );
    }

    const keyPath = path.join(KEYS_DIR, `${puzzleId}.json`);
    const hasKey = fs.existsSync(keyPath);
    const keyData = hasKey ? JSON.parse(fs.readFileSync(keyPath, "utf8")) : null;
    const explicitlyUnlocked = Boolean(keyData && keyData.unlockAnswerKeyOnHub === true);

    const manifestEntry = {
      puzzleId,
      slug,
      title: raw.title,
      date: raw.date,
      setting: raw.setting,
      path: `./puzzles/${slug}/`
    };

    // Option 1 (Newest-case rule): unlock spoiler-shielded Answer Key link for previous cases,
    // or for the newest case only when explicitly unlocked via data/keys/<id>.json (`unlockAnswerKeyOnHub: true`)
    if (SHOW_PAST_ANSWER_KEYS_ON_HUB && hasKey && (puzzleId !== latestPuzzleId || explicitlyUnlocked)) {
      manifestEntry.answerKeyPath = `./answer-keys/reveal-${puzzleId}/`;
    }

    manifest.push(manifestEntry);

    // Build Answer Key outputs if key file exists
    if (hasKey) {
      const discordKeyMd = formatDiscordAnswerKey(publicPayload, keyData.privateAnswerKey);

      // 1. Tracked Markdown file in "Answer Key/Reveal #XXX.md"
      const mdPath = path.join(ANSWER_KEY_MD_DIR, `Reveal #${puzzleId}.md`);
      fs.writeFileSync(mdPath, discordKeyMd + "\n", "utf8");

      // 2. Unlisted mobile-friendly web page in "_site/answer-keys/reveal-XXX/index.html"
      const webKeyDir = path.join(SITE_KEYS_DIR, `reveal-${puzzleId}`);
      fs.mkdirSync(webKeyDir, { recursive: true });

      const keyPayload = {
        puzzleId,
        slug,
        title: raw.title,
        date: raw.date,
        setting: raw.setting,
        privateAnswerKey: keyData.privateAnswerKey
      };

      const keyHtml = keyTpl
        .replaceAll("{{PAGE_TITLE}}", escapeHtml(`Reveal #${puzzleId} — ${raw.title} Answer Key`))
        .replaceAll("{{PUZZLE_TITLE}}", escapeHtml(raw.title))
        .replace("{{ANSWER_KEY_JSON}}", safeJsonForScript(keyPayload))
        .replace("{{DISCORD_KEY_TEXT_JSON}}", safeJsonForScript(discordKeyMd));

      fs.writeFileSync(path.join(webKeyDir, "index.html"), keyHtml, "utf8");
    }
  }

  // Sort manifest newest-first for Hub display
  manifest.sort((a, b) => Number(b.puzzleId) - Number(a.puzzleId));

  const manifestJson = JSON.stringify(manifest, null, 2) + "\n";
  fs.writeFileSync(path.join(ROOT, "puzzles.json"), manifestJson, "utf8");
  fs.writeFileSync(path.join(SITE_DIR, "puzzles.json"), manifestJson, "utf8");

  const hubHtml = hubTpl.replace(
    "{{PUZZLES_MANIFEST_JSON}}",
    safeJsonForScript(manifest)
  );
  fs.writeFileSync(path.join(SITE_DIR, "index.html"), hubHtml, "utf8");

  console.log(`Built ${manifest.length} puzzle(s) into _site/ (puzzles/rxdaily-XXX, Hub, Answer Keys) and updated Answer Key/*.md + puzzles.json.`);
}

build();
