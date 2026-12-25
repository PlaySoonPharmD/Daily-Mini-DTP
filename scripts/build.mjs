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
const ANSWER_KEY_WEB_DIR = path.join(ROOT, "answer-keys");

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
  const blocks = privateAnswerKey.dtps.map((d) => [
    `**Priority #${d.priority}:** ${d.problem}`,
    `**Rec:** ${d.recommendation}`,
    `*Why:* ${d.rationale}`
  ].join("\n"));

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

function build() {
  const puzzleTpl = fs.readFileSync(path.join(TEMPLATES_DIR, "puzzle.html"), "utf8");
  const hubTpl = fs.readFileSync(path.join(TEMPLATES_DIR, "hub.html"), "utf8");
  const keyTpl = fs.readFileSync(path.join(TEMPLATES_DIR, "answer-key.html"), "utf8");

  if (!fs.existsSync(CASES_DIR)) {
    throw new Error(`Cases directory not found: ${CASES_DIR}`);
  }

  const caseFiles = fs.readdirSync(CASES_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort((a, b) => Number(path.basename(a, ".json")) - Number(path.basename(b, ".json")));

  const manifest = [];
  fs.mkdirSync(ANSWER_KEY_MD_DIR, { recursive: true });
  fs.mkdirSync(ANSWER_KEY_WEB_DIR, { recursive: true });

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

    const puzzleDir = path.join(ROOT, slug);
    fs.mkdirSync(puzzleDir, { recursive: true });

    const pageTitle = `${raw.title} • ${raw.setting}`;
    const metaDesc = `${raw.title} (${raw.setting}) — 10-minute Canadian pharmacy DTP sprint puzzle.`;

    const puzzleHtml = puzzleTpl
      .replaceAll("{{PAGE_TITLE}}", escapeHtml(pageTitle))
      .replaceAll("{{META_DESCRIPTION}}", escapeHtml(metaDesc))
      .replace("{{PUBLIC_CASE_JSON}}", safeJsonForScript(publicPayload));

    fs.writeFileSync(path.join(puzzleDir, "index.html"), puzzleHtml, "utf8");

    manifest.push({
      puzzleId,
      slug,
      title: raw.title,
      date: raw.date,
      setting: raw.setting,
      path: `./${slug}/`
    });

    // Build Answer Key outputs if key file exists
    const keyPath = path.join(KEYS_DIR, `${puzzleId}.json`);
    if (fs.existsSync(keyPath)) {
      const keyData = JSON.parse(fs.readFileSync(keyPath, "utf8"));
      const discordKeyMd = formatDiscordAnswerKey(publicPayload, keyData.privateAnswerKey);

      // 1. Markdown file in "Answer Key/Reveal #XXX.md"
      const mdPath = path.join(ANSWER_KEY_MD_DIR, `Reveal #${puzzleId}.md`);
      fs.writeFileSync(mdPath, discordKeyMd + "\n", "utf8");

      // 2. Unlisted mobile-friendly web page in "answer-keys/reveal-XXX/index.html"
      const webKeyDir = path.join(ANSWER_KEY_WEB_DIR, `reveal-${puzzleId}`);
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

  fs.writeFileSync(
    path.join(ROOT, "puzzles.json"),
    JSON.stringify(manifest, null, 2) + "\n",
    "utf8"
  );

  const hubHtml = hubTpl.replace(
    "{{PUZZLES_MANIFEST_JSON}}",
    safeJsonForScript(manifest)
  );
  fs.writeFileSync(path.join(ROOT, "index.html"), hubHtml, "utf8");

  console.log(`Built ${manifest.length} puzzle(s), Hub index.html, and Answer Keys.`);
}

build();
