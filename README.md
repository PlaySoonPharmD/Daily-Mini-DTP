# RxDaily — Daily 10-Minute Canadian Pharmacy DTP Puzzles

A mobile-friendly, zero-dependency static web app for daily 10-minute Canadian clinical pharmacy Drug Therapy Problem (DTP) sprints.

- **Live Hub:** https://playsoonpharmd.github.io/Daily-Mini-DTP/
- **Puzzle URLs:** `https://playsoonpharmd.github.io/Daily-Mini-DTP/puzzles/rxdaily-001/`
- **Daily Release:** New puzzle generated and published automatically at **6:00 AM Pacific Time (`America/Vancouver`)**.

## Clean Repository Structure

Generated HTML lives in `_site/` (gitignored) and is built & validated automatically by GitHub Actions on every push to `main`, so the repo root stays clean no matter how many daily puzzles accumulate.

```text
Daily-Mini-DTP/
├── .github/workflows/deploy.yml    # Builds `_site/`, runs `validate.mjs`, deploys GitHub Pages
├── Answer Key/                     # Discord-formatted Markdown keys (`Reveal #001.md`, ...)
├── data/
│   ├── cases/                      # Public case JSON files (`001.json`, ...)
│   └── keys/                       # Answer key JSON files (`001.json`, ...)
├── docs/BLUEPRINT.md               # Complete clinical & UI specification
├── scripts/                        # `build.mjs`, `validate.mjs`, `format-discord.mjs`
├── templates/                      # Reusable HTML templates (`puzzle`, `hub`, `answer-key`)
├── puzzles.json                    # Lightweight public manifest (zero answers)
└── README.md
```

## Local Commands

```bash
node scripts/build.mjs              # Build `_site/`, update `puzzles.json` & `Answer Key/*.md`
node scripts/validate.mjs           # Verify zero spoilers, SI units, CrCl, ISMP Canada safety
node scripts/format-discord.mjs 001 # Print Section 5.1 & 5.2 Discord copy-paste text
```