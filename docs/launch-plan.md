# Launch week: Bioconductor Package Monitor with n8n, Slack and Google Sheets (github)

Date: 2026-12-19

## Day 1

- Engine job publishes `benthepythondev00/bioconductor-packages-scraper-n8n-workflow`, pushes the verified bundle, creates the `v1.0.0` release for the GitHub Action, reads back the raw README, workflow JSON, `action.yml` and `llms.txt`, and records the verified live URL in `ecosystem_dist` and `organic`.
- Engine job adds repository topics for `n8n`, `n8n-workflow`, `bioconductor`, `bioinformatics`, `r-packages`, `genomics`, `apify`, `github-actions` and `workflow-automation`.

## Day 2-3

- Engine job reads GitHub repository traffic (views, clones), stars, forks and release downloads for `bioconductor-packages-scraper-n8n-workflow`.
- Draft for Ben only: one short factual reply in an n8n community or Bioconductor support thread where someone asks how to track new or changed packages, disclosing authorship and linking the repository. No unsolicited posts and no n8n template submission, since n8n template submissions are skipped.
- Engine job watches Apify Actor runs for `bioconductor-packages-scraper` and refreshes the real-run example and README run date after later successful runs.

## Day 4-7

- Engine job compares the Apify Actor run count for `bioconductor-packages-scraper` with the day 1 baseline to check for referral runs.
- Engine job refreshes `data/actor.json` if Apify pricing or metadata drifts.
- Engine job answers any GitHub issue with setup problems and fixes the workflow JSON if a real import error is reported.
- Separate follow-up check: the Actor build reads the Bioconductor 3.20 JSON index while the current release is 3.24. Evaluate an Actor update (not part of this workflow asset) and update the README date if the Actor starts returning 3.24 rows.

## Measure

- GitHub repository views: at least 40 by day 7
- GitHub clones and release downloads: at least 8 by day 7
- New Apify runs for `bioconductor-packages-scraper`: at least 1 attributable to the repository by day 7
- Workflow import or CLI failures reported: 0 unresolved by day 7
