# RxDaily — Daily 10-Minute Canadian Pharmacy DTP Puzzles

A mobile-friendly, zero-dependency static web app for daily 10-minute Canadian clinical pharmacy Drug Therapy Problem (DTP) sprints.

- **Live Hub:** https://playsoonpharmd.github.io/Daily-Mini-DTP/
- **Daily Release:** New puzzle generated and published automatically at **6:00 AM Pacific Time (`America/Vancouver`)**.

## Directory Structure

```text
Daily-Mini-DTP/
├── .github/workflows/deploy.yml    # GitHub Pages deployment workflow
├── index.html                      # Mobile-friendly Hub listing latest & past puzzles
├── puzzles.json                    # Public puzzle manifest (zero answers)
├── rxdaily-001/index.html          # Zero-dependency single-file puzzle (NO answers)
├── answer-keys/reveal-001/         # Unlisted mobile-friendly web Answer Key
├── Answer Key/Reveal #001.md       # Discord-formatted Markdown Answer Key
├── data/cases/                     # Public case JSON files
├── data/keys/                      # Answer key JSON files
├── templates/                      # Reusable HTML templates (puzzle, hub, answer key)
├── scripts/                        # build.mjs, validate.mjs, format-discord.mjs
└── docs/BLUEPRINT.md               # Complete clinical & UI specification
```

## Commands

```bash
node scripts/build.mjs              # Build all puzzles, Hub, and Answer Keys
node scripts/validate.mjs           # Verify zero spoilers, SI units, CrCl, ISMP rules
node scripts/format-discord.mjs 001 # Print Section 5.1 & 5.2 Discord copy-paste text
```