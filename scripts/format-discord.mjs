#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const BASE_URL = "https://playsoonpharmd.github.io/Daily-Mini-DTP";

function formatDisplayDate(iso) {
  const [y, m, d] = String(iso).split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString("en-CA", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC"
  });
}

function padRight(str, len) {
  return String(str).padEnd(len, " ");
}

function formatLabTable(labs) {
  const rows = labs.map((l) => [
    l.name,
    l.today,
    l.previous || "—",
    l.ref || "—"
  ]);
  const headers = ["Parameter", "Today", "Prior", "Ref"];
  const widths = headers.map((h, i) =>
    Math.max(h.length, ...rows.map((r) => String(r[i]).length))
  );

  const headerLine = headers.map((h, i) => padRight(h, widths[i])).join(" | ");
  const sepLine = widths.map((w) => "-".repeat(w)).join("-|-");
  const bodyLines = rows.map((r) => r.map((v, i) => padRight(v, widths[i])).join(" | "));

  return ["```text", headerLine, sepLine, ...bodyLines, "```"].join("\n");
}

function main() {
  let puzzleId = process.argv[2];
  if (!puzzleId) {
    const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "puzzles.json"), "utf8"));
    puzzleId = manifest[0]?.puzzleId;
  }
  if (!puzzleId) {
    console.error("Usage: node scripts/format-discord.mjs <puzzleId>");
    process.exit(1);
  }

  puzzleId = String(puzzleId).padStart(3, "0");
  const caseData = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "cases", `${puzzleId}.json`), "utf8"));
  const c = caseData.publicCase;
  const p = c.patient;
  const prettyDate = formatDisplayDate(caseData.date);

  const allergyStr = c.allergies.length === 0
    ? "NKDA"
    : c.allergies.map((a) => a.reaction ? `${a.agent} (${a.reaction})` : a.agent).join("; ");

  const pmhxLines = c.pmhx.map((item, i) => `${i + 1}. ${item.name}${item.duration ? ` (${item.duration})` : ""}`);
  const medLines = c.medications.map((m, i) => `${i + 1}. ${m.name} — ${m.sig} [${m.status}]`);
  const hintLines = c.hints.map((h) => `- ${h.label}: ||${h.text}||`);

  const puzzleUrl = `${BASE_URL}/puzzles/rxdaily-${puzzleId}/`;
  const answerKeyUrl = `${BASE_URL}/answer-keys/reveal-${puzzleId}/`;

  const morningDrop = [
    `# 💊 ${caseData.title} — ${caseData.setting} (${prettyDate})`,
    `**Play Interactive (iPhone / Desktop):** ${puzzleUrl}`,
    `**Goal:** 10-min sprint | **1–3 core pharmacotherapy DTPs (max 3)** + 1-line drug recs`,
    "",
    `**ID:** ${p.initials} (${p.pronouns}), ${p.age} yo ${p.sex} | ${p.location} | ${p.weightKg} kg, ${p.heightCm} cm`,
    `**Allergy:** ${allergyStr}`,
    `**CC:** ${c.chiefComplaint}`,
    "",
    `**HPI:** ${c.hpi}`,
    "",
    `**PMHx (${c.pmhx.length}):**`,
    ...pmhxLines,
    "",
    `**Current Meds:**`,
    ...medLines,
    "",
    `**Vitals:** BP ${c.vitals.bp} | HR ${c.vitals.hr} | T ${c.vitals.temp} | RR ${c.vitals.rr} | SpO2 ${c.vitals.spo2}`,
    `**Exam:** ${c.exam}`,
    "",
    `**Canadian SI Labs:**`,
    formatLabTable(c.labs),
    c.diagnostics ? `**Diagnostics:** ${c.diagnostics}` : "",
    "",
    `**Optional Hints (click to reveal):**`,
    ...hintLines
  ].filter((line, idx, arr) => !(line === "" && arr[idx - 1] === "")).join("\n");

  const keyMdPath = path.join(ROOT, "Answer Key", `Reveal #${puzzleId}.md`);
  const answerKeyMd = fs.existsSync(keyMdPath) ? fs.readFileSync(keyMdPath, "utf8").trim() : "(Answer key not found)";

  console.log("=== DISCORD MORNING DROP (ZERO SPOILERS) ===");
  console.log(morningDrop);
  console.log("\n=== ON-DEMAND ANSWER KEY (PASTE WHEN GROUP IS DONE) ===");
  console.log(`Web Reveal Link: ${answerKeyUrl}\n`);
  console.log(answerKeyMd);
}

main();
