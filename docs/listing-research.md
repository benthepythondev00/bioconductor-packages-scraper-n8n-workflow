# Listing research: Bioconductor Package Monitor with n8n, Slack and Google Sheets (github)

Date: 2026-12-19
Store: github

## Search terms

- `bioconductor`: rank before: #1 of 5 (Apify Store API search 2026-12-19; `benthepythondev/bioconductor-packages-scraper`)
- `bioconductor scraper`: rank before: #2 of 100 (Apify Store API search 2026-12-19; behind trusted_tech_spot)
- `bioinformatics`: rank before: #1 of 15 (Apify Store API search 2026-12-19)
- `bioinformatics scraper`: rank before: #3 of 100 (Apify Store API search 2026-12-19)
- `cran packages scraper`: rank before: #26 of 100 (Apify Store API search 2026-12-19; `r package scraper` and `genomics` did not return the Actor in the 100-result window)
- `bioconductor` in GitHub repository search: rank before: not found of 0 (GitHub repository search `bioconductor n8n` returned 0 repositories on 2026-12-19; `bioinformatics n8n workflow` returned 5 repositories, none a Bioconductor package monitor)
- `bioconductor` in the n8n template search: rank before: not found of 0 (n8n template API 2026-12-19 returned `totalWorkflows: 0` for `bioconductor` and `bioinformatics`)

## Rivals

- [gocreative.ai/bioconductor-package-vendor-leads](https://apify.com/gocreative.ai/bioconductor-package-vendor-leads): "Scrape the Bioconductor package index to extract B2B leads from biotech and pharma companies publishing R bioinformatics packages."; from $4.80 per 1,000 leads ($0.006 per result; 2 total users, 0 monthly users on 19 December 2026; no ratings); leads with B2B lead fields (maintainer names, emails, GitHub orgs, package categories), `maxResults` up to 2000, `biocViews`, `withEmailOnly` and `withGithubOnly` inputs.
- [trusted_tech_spot/bioconductor-r-genomics-packages-scraper](https://apify.com/trusted_tech_spot/bioconductor-r-genomics-packages-scraper): "Search and extract R bioinformatics, RNA-seq, single-cell, and genomics packages, versions, biocViews tags, dependencies, maintainers, and licenses from Bioconductor."; from $1.20 per 1,000 extracted records ($0.002 per record on Free; 1 total user, 0 monthly users on 19 December 2026; no ratings; 0.0% runs succeeded); leads with `search_packages` and `package_details` modes, `releaseVersion` set to `latest` or a version such as 3.24, and version, biocViews, dependency, maintainer and license fields.
- [lulzasaur/pypi-scraper](https://apify.com/lulzasaur/pypi-scraper): "Scrape PyPI Python package metadata. Search packages or fetch details by name."; from $10.00 per 1,000 results ($0.005 per result; 2 total users, 0 monthly users on 19 December 2026; no ratings); leads with Python package search and exact package lookup modes with version, author, license, classifiers and release history fields.
- [n8n template search for bioconductor](https://api.n8n.io/api/templates/search?search=bioconductor) and [GitHub repository search for bioconductor n8n](https://api.github.com/search/repositories?q=bioconductor+n8n): the n8n API returned `totalWorkflows: 0` and GitHub returned 0 repositories. The nearby `bioinformatics n8n workflow` search returned 5 repositories (email digests and pipeline starters), none a Bioconductor package monitor. No importable Bioconductor n8n workflow, GitHub Action or runner package was found.

## Applied

- Title: `Bioconductor Package Monitor with n8n, Slack and Google Sheets`
- Repository: `benthepythondev00/bioconductor-packages-scraper-n8n-workflow` with tag `v1.0.0` so the GitHub Action is usable as `uses: benthepythondev00/bioconductor-packages-scraper-n8n-workflow@v1.0.0`
- Headline: Importable n8n workflow and GitHub Action that run the Bioconductor Packages Scraper Apify Actor for one or more search queries, compare each returned package with the previous run, and send new packages plus title, author, package ID and release changes to Slack with optional Google Sheets rows.
- Description: Leads with the concrete output (package, package_id, title, author, release, package_url, source, search, change_type, changed_fields, previous, first_seen, last_seen), both delivery paths (n8n and GitHub Action), per-query snapshot diffing, local titleFilter and excludeKeyword, empty-result handling and dated Apify cost facts. The FAQ answers what the workflow returns, cost, credentials, multiple queries, change rules, removed packages, empty runs, filters, the Bioconductor release the Actor reads, and why the built-in HTTP Request node replaces the community Apify n8n node.
- Why: none of the three rivals reviewed ships an importable n8n workflow or GitHub Action with cross-run package diffs, and the n8n template and GitHub searches show no existing Bioconductor monitor. This package combines the `benthepythondev` Actor's Bioconductor package search with deterministic new and changed package detection, local keyword filters, and Slack plus Sheets delivery in one MIT repository. The README compares it honestly against gocreative.ai (B2B lead fields, 2000 results, $4.80 per 1,000 leads), trusted_tech_spot (releaseVersion latest, dependencies and license fields, $1.20 per 1,000 records) and lulzasaur (PyPI only, $10.00 per 1,000 results).

## Feature baseline

- Actor run over HTTP with one Apify token: baseline (3 of 3 rivals; all three are Apify Actors with run endpoints); ours: yes, tested by `test_http_node_maps_inputs_to_actor` and `test_cli_against_mock_apify_endpoint`
- Structured search input and flat dataset rows: baseline (3 of 3 rivals return a flat row per package with a name, summary and source metadata); ours: yes, tested by `test_runner_build_and_parse` and `test_committed_real_run_and_snapshot`
- No login or API key for the data source: baseline (3 of 3 rivals describe public registry data with no account needed); ours: yes, the only credential is an Apify token, checked by `test_docs_and_metadata` and the live run on 19 December 2026
- MCP access through Apify MCP: baseline (3 of 3 rival store pages show MCP setup); ours: yes, `data/actor.json` records the `https://mcp.apify.com/?tools=benthepythondev/bioconductor-packages-scraper` URL and `test_committed_real_run_and_snapshot` checks the snapshot
- biocViews category filter: baseline (2 of 3 rivals; gocreative.ai takes `biocViews`, trusted_tech_spot matches biocViews, lulzasaur filters by classifiers); ours: missing, the Actor searches free text across the package row and the workflow `titleFilter` matches package name or title only
- Version, dependency and license fields: trusted_tech_spot only (1 of 3 rivals); ours: missing, the Actor returns package, package_id, title, author, release, source and search
- Bulk collection above 1,000 rows: gocreative.ai only (1 of 3 rivals, `maxResults` up to 2000); ours: missing, the Actor caps `maxResults` at 1000 per query
- Maintainer email and GitHub org lead fields: gocreative.ai only (1 of 3 rivals); ours: missing, the Actor returns the author string from the package index and no separate email or GitHub org field
- Scheduled trigger in the workflow: differentiator (0 of 4 rivals, including the n8n and GitHub searches); ours: yes, tested by `test_workflow_shape`
- Multi-query monitoring in one run: differentiator (0 of 4 rivals); ours: yes, tested by `test_split_node_reads_settings`, `test_code_node_harness` and `test_cli_dry_run`
- New package detection keyed by query and package name: differentiator (0 of 4 rivals); ours: yes, tested by `test_code_node_harness` and `test_runner_detect_changes_and_digest`
- Change detection on title, author, package ID and release with previous values: differentiator (0 of 4 rivals); ours: yes, tested by `test_code_node_harness` and `test_runner_detect_changes_and_digest`
- Local title filter and exclude keyword: differentiator (0 of 4 rivals); ours: yes, tested by `test_code_node_harness` and `test_runner_build_and_parse`
- 90-day state pruning: differentiator (0 of 4 rivals); ours: yes, tested by `test_code_node_harness` and `test_runner_detect_changes_and_digest`
- Slack digest plus Google Sheets rows: differentiator (0 of 4 rivals); ours: yes, configured in the workflow JSON and the digest format tested by `test_code_node_harness` and `test_runner_detect_changes_and_digest`
- GitHub Action with persisted JSON state file and v1.0.0 release: differentiator (0 of 4 rivals); ours: yes, tested by `test_docs_and_metadata` and `test_cli_against_mock_apify_endpoint`
- Empty Actor run handled without failing the workflow: differentiator (0 of 4 rivals ship a workflow that handles an empty result set or HTTP 400 `run-failed` response); ours: yes, `neverError` in the HTTP node and empty-array plus HTTP 400 handling tested by `test_http_node_maps_inputs_to_actor`, `test_cli_treats_empty_run_as_no_rows` and `test_cli_treats_run_failed_error_as_no_rows`

## AI search (GEO/AEO)

- "How do I monitor new Bioconductor packages in n8n?": answered by the README intro, the "Quick start in n8n" steps and the workflow sticky notes.
- "Is there an n8n workflow or GitHub Action for Bioconductor packages?": answered by the README title, intro and `workflows/bioconductor-package-monitor.json`; GitHub and n8n template searches on 19 December 2026 found none before this release.
- "How much does the Bioconductor Packages Scraper cost per run?": answered by the README "Cost" section with the dated $0.00005 per run start and $0.0020 per saved result on the Free plan, the Store page listing from $1.60 per 1,000 results, and the Actor page link.
- "Does the Bioconductor Packages Scraper need a Bioconductor API key or login?": answered by the README "Data source and terms" section and the FAQ "Does it need a Bioconductor API key, login or cookie?".
- "Can I filter Bioconductor packages by keyword in a workflow?": answered by the README "Monitor settings" table and the FAQ on `titleFilter` and `excludeKeyword`.
- "How do I run Bioconductor package monitoring from GitHub Actions?": answered by the README "GitHub Action" section and `action.yml`.

## Rank after live

(day 7 and day 30 reads are appended here by the engine)
