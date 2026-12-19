# Bioconductor Package Monitor with n8n, Slack and Google Sheets

This repository contains an importable **n8n workflow** and a matching **GitHub Action** that run the [Bioconductor Packages Scraper](https://apify.com/benthepythondev/bioconductor-packages-scraper) Apify Actor for one or more search queries, compare each returned package with the previous run, and send new packages plus title, author, package ID and release changes to Slack with optional Google Sheets rows. It is built for bioinformatics developers, research software engineers, data librarians and R package maintainers who track Bioconductor packages by topic or by maintainer.

The workflow needs one Apify API token and n8n workflow static data. It needs no database, LLM key or separate scraping code. The Actor reads the public Bioconductor package JSON index without a login or cookie. This workflow calls the Actor through Apify's synchronous run endpoint, so it does not depend on the community Apify n8n node that has reported polling and error routing bugs ([n8n issue 46896](https://github.com/n8n-io/n8n/issues/46896), [n8n issue 28095](https://github.com/n8n-io/n8n/issues/28095)).

## What is in this repository

- `workflows/bioconductor-package-monitor.json`: importable n8n workflow with sticky notes, a Set node for every monitor setting, one Actor request per query, a Code node that normalizes rows, applies local filters, compares with the snapshot, prunes stale state and builds the digest, a Slack digest, a Split Out node and a Google Sheets append.
- `action.yml` and `scripts/run_bioconductor_packages.py`: composite GitHub Action and standard-library Python CLI that run the same Actor, keep changes in a JSON state file, and write a JSON array of new and changed packages plus a plain-text digest.
- `examples/real-run.json`: five real package rows returned by the live Actor run on 19 December 2026 for the input `{"query": "genomics", "maxResults": 5}`.
- `examples/input-real-run.json`: the input used for that live run.
- `data/actor.json`: snapshot of the public Apify Store metadata and current pricing events.
- `tests/`: offline tests for the workflow JSON, the Code node logic, the runner CLI, the committed real run and the published bundle.
- `docs/listing-research.md` and `docs/launch-plan.md`: listing research and launch notes.

## Quick start in n8n

1. Create an n8n **HTTP Request** credential of type **Header Auth**. Set the header name to `Authorization` and the value to `Bearer YOUR_APIFY_TOKEN` (the full header looks like `Authorization: Bearer YOUR_APIFY_TOKEN`). Never put a token in the workflow JSON.
2. In n8n, create a new workflow, choose **Import from File** and select `workflows/bioconductor-package-monitor.json`.
3. Open **Set monitor settings** and edit `queries`, `maxResults`, the optional local filters, `stateDays` and `slackWebhookUrl`. The defaults search `genomics, single-cell`, request up to 10 packages per query and leave a placeholder Slack webhook.
4. Select your Header Auth credential on **Run Bioconductor Packages Scraper**.
5. Replace the Google Sheet ID on **Append to Google Sheets** or disable that node if you only need the Slack digest.
6. Click **Execute workflow** once to seed the snapshot, then activate **Daily schedule**.

If no packages are returned, or every returned package matches the snapshot, the Code node returns no items and the Slack and Google Sheets nodes are skipped.

## Monitor settings

| Setting | Default | What it does |
|---|---|---|
| `queries` | `genomics, single-cell` | Comma or newline separated package or topic queries passed to the Actor as `query`. Duplicates are removed; at most 20 queries per run, each up to 120 characters. Each query is sent as its own Actor input. |
| `maxResults` | `10` | Maximum Bioconductor packages requested per query, from 1 to 1000. |
| `titleFilter` | empty | Comma-separated terms applied locally. A package is kept when any term appears in its `package` name or `title`, case-insensitive, such as `single-cell` or `CRISPR`. |
| `excludeKeyword` | empty | Comma-separated words applied locally. A package is dropped when any term appears in its name, title or author, such as `deprecated` or `proteomics`. |
| `stateDays` | `90` | Days a package stays in the snapshot before it is pruned, from 1 to 3650. |
| `slackWebhookUrl` | placeholder | Slack incoming webhook used by **Send Slack digest**. |

The workflow passes each query to the Actor as `{"query": "<term>", "maxResults": <number>}`. The other settings are applied locally after the Actor returns rows.

## Output fields

Each new or changed package becomes one row. The Slack digest shows the package name, change type, query, release, title, author and package page link.

| Field | Example from the live run |
|---|---|
| `change_type` | `new` or `updated` |
| `changed_fields` | `["title"]` for an updated package, `[]` for a new package |
| `previous` | Previous values for the changed fields |
| `package` | `ChromSCape` |
| `package_id` | `1604` |
| `title` | `Analysis of single-cell epigenomics datasets with a Shiny App` |
| `author` | `Pacome Prompsy` |
| `release` | `213` |
| `package_url` | `https://bioconductor.org/packages/release/bioc/html/ChromSCape.html` |
| `source` | `Bioconductor` |
| `search` | The query that returned the package, for example `genomics` |
| `first_seen` | Timestamp when the snapshot first saw this package for the query |
| `last_seen` | Timestamp of the latest run that returned this package |

## How change detection works

The snapshot is keyed by search query and package name (`package`). The first run marks every returned package as `new`. Later runs mark a package `updated` when its `title`, `author`, `package_id` or `release` differs from the stored snapshot, and record the previous values in `previous` and the field names in `changed_fields`.

New and changed rows are sorted by package name. Removed packages are not reported, because result caps and index changes can move a package in and out of the returned rows without the package itself changing. In n8n the snapshot lives in workflow static data under `bioconductorPackagesSeen`. In the GitHub Action it lives in a JSON state file. State entries not seen for `stateDays` days (default 90) are pruned. Deduplication and comparison run after the Actor returns rows, so a scheduled run still pays Actor per-result charges for every row the Actor saves, including rows the workflow already saw.

## GitHub Action

The same repository ships a composite GitHub Action for scheduled or CI runs without n8n:

```yaml
name: Bioconductor package monitor

on:
  schedule:
    - cron: "0 8 * * 1"
  workflow_dispatch:

jobs:
  bioconductor:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: benthepythondev00/bioconductor-packages-scraper-n8n-workflow@v1.0.0
        with:
          apify_token: ${{ secrets.APIFY_TOKEN }}
          queries: "genomics, single-cell"
          max_results: "10"
          title_filter: ""
          exclude_keyword: "deprecated"
          state_days: "90"
          state_file: bioconductor-packages-state.json
          output_path: bioconductor-packages.json
```

The Action writes the JSON array to `output_path` and exposes five outputs: `count`, `new_count`, `updated_count`, `digest` and `output_path`. Commit the state file or cache it between workflow runs so later runs compare against the previous snapshot.

Run the same runner locally with Python 3.9 or newer:

```bash
APIFY_TOKEN=your_token python3 scripts/run_bioconductor_packages.py \
  --queries "genomics, single-cell" \
  --max-results 10 \
  --title-filter "" \
  --exclude-keyword "" \
  --state-days 90 \
  --state-file bioconductor-packages-state.json \
  --output bioconductor-packages.json
```

Add `--dry-run` to print the Actor inputs and filter settings without making a request.

## Cost

The workflow and runner code are MIT licensed and free. Apify bills the Actor separately under pay-per-event pricing. On 19 December 2026 the Apify Store page listed the Actor from $1.60 per 1,000 results. The active pricing events on that date were $0.00005 per run start and $0.0020 per saved result on the Free plan, with lower per-result tiers on Bronze ($0.0018), Silver ($0.0017) and Gold ($0.0016), and lower start tiers on Bronze ($0.000045), Silver ($0.0000425) and Gold ($0.00004). Each query in `queries` is a separate Actor run, so two queries with `maxResults` set to 10 cost up to 20 result events plus two start events, about $0.0401 on the Free plan. The live 5-row run on 19 December 2026 completed in about 3.3 seconds and reported $0.00014 in Apify platform usage. Check the [Actor page](https://apify.com/benthepythondev/bioconductor-packages-scraper) for current rates before your first paid run.

Local filters, snapshot diffing and state pruning run after the Actor returns rows, so a scheduled run still pays per row for rows that are filtered out or already seen. Keep `queries` and `maxResults` narrow and use a weekly schedule if daily runs cost more than the monitor is worth.

## Data source and terms

Bioconductor is a project that develops and distributes open source software for the analysis of biological data. Its [About page](https://bioconductor.org/about/) states the mission "to develop, support, and disseminate free open source software that facilitates rigorous and reproducible analysis of data from current and emerging biological assays", and [release announcements](https://bioconductor.org/about/release-announcements/) show releases twice each year. The package JSON index is served publicly without a login.

The Actor build 1.0.5 reads the Bioconductor **3.20** package index (`https://bioconductor.org/packages/json/3.20/bioc/packages.js`), while the current Bioconductor release on 19 December 2026 is **3.24** ([release announcements](https://bioconductor.org/about/release-announcements/)). Package rows therefore reflect the index the Actor fetches. Check the [Actor page](https://apify.com/benthepythondev/bioconductor-packages-scraper) for newer builds.

Each Bioconductor package carries its own license and its authors keep copyright, so keep the `package`, `author` and `package_url` fields with any rows you share and check the package page before redistributing files. The `author` field can contain a maintainer name and email address as published in the package index. You are responsible for the personal data you collect and must not use it for unsolicited marketing. This repository wraps the already-listed Apify Actor and adds no new scraping code. It is an independent automation package and is not affiliated with or endorsed by Bioconductor.

## Compared with other n8n and GitHub options

| Option | What it offers | How this repository differs |
|---|---|---|
| [gocreative.ai/bioconductor-package-vendor-leads](https://apify.com/gocreative.ai/bioconductor-package-vendor-leads) | 2 total users, 0 monthly users on 19 December 2026; from $4.80 per 1,000 leads ($0.006 per result); no ratings; B2B lead fields (maintainer names, emails, GitHub orgs, categories), `maxResults` up to 2000, `biocViews`, `withEmailOnly`, `withGithubOnly`. | Ships an importable n8n workflow and GitHub Action with cross-run change detection, local title and keyword filters, 90-day state pruning, Slack digest and Google Sheets rows. gocreative.ai returns extra lead fields and allows 2000 rows per run. |
| [trusted_tech_spot/bioconductor-r-genomics-packages-scraper](https://apify.com/trusted_tech_spot/bioconductor-r-genomics-packages-scraper) | 1 total user, 0 monthly users on 19 December 2026; from $1.20 per 1,000 extracted records ($0.002 per record on Free); no ratings; `search_packages` and `package_details` modes, `releaseVersion` latest or specific, versions, biocViews tags, dependencies, maintainers and licenses. | Adds n8n and GitHub Action delivery, snapshot diffing by query and package name, change digests, Google Sheets output and tests. trusted_tech_spot reads a configurable release and returns dependency, license and biocViews fields that this Actor does not expose. |
| [lulzasaur/pypi-scraper](https://apify.com/lulzasaur/pypi-scraper) | 2 total users, 0 monthly users on 19 December 2026; from $10.00 per 1,000 results ($0.005 per result); no ratings; Python package search and lookup modes with version, license, classifiers and release history. | Focuses on the `benthepythondev` Bioconductor Actor with ready n8n and GitHub Action monitoring. lulzasaur covers PyPI packages, not Bioconductor packages, and ships no workflow or diffing. |
| [n8n template search](https://api.n8n.io/api/templates/search?search=bioconductor) and [GitHub search](https://api.github.com/search/repositories?q=bioconductor+n8n) | On 19 December 2026 the n8n template search for `bioconductor` returned `totalWorkflows: 0`, and GitHub repository search for `bioconductor n8n` returned 0 repositories. | Provides the first Bioconductor focused n8n workflow, GitHub Action and Python runner package found for the `bioconductor-packages-scraper` Actor. |

## FAQ

### What does the workflow return?

One row per new or changed Bioconductor package with the package name, package ID, title, author, release, Bioconductor package page URL, source, search query, first seen and last seen timestamps, change type, changed fields and previous values.

### Does it send only new or changed packages?

Yes. The Code node stores seen packages in n8n workflow static data, or the GitHub Action stores them in a JSON state file. Repeated runs skip unchanged packages and send nothing when no package changed.

### Does it need a Bioconductor API key, login or cookie?

No. The Actor reads the public Bioconductor package JSON index. The only external credential is an Apify API token. Slack and Google Sheets are optional destinations. There is no database or AI provider key.

### How much does a run cost?

Apify pay-per-event pricing applies: a start event plus one per-result event for every package saved to the dataset. On 19 December 2026 the Free plan rate was $0.00005 per run start and $0.0020 per saved result, and the Store page listed the Actor from $1.60 per 1,000 results. Each query in `queries` starts its own run. See the [Bioconductor Packages Scraper Actor page](https://apify.com/benthepythondev/bioconductor-packages-scraper) for current prices and plan discounts.

### Can I monitor several research topics at once?

Yes. Put up to 20 queries in `queries`, separated by commas or newlines. Each query becomes a separate Actor input and the snapshot keeps results per query and package name.

### What counts as a change?

A package is `updated` when its `title`, `author`, `package_id` or `release` differs from the stored snapshot. `changed_fields` lists which of those fields changed and `previous` holds their earlier values.

### Why does it not report removed packages?

Result caps and package index changes can move a package out of a query's results without any change to the package. Reporting removals would create false alerts, so the workflow reports new and changed packages only.

### What happens when the query returns no packages?

The Actor returns an empty dataset (HTTP 201 with `[]`) when a query matches nothing. The workflow HTTP node uses `neverError` so an error response reaches the Code node instead of aborting the run, and the Code node and runner ignore empty arrays, the `no_results` marker and HTTP 400 `run-failed` responses. No Slack message or Sheets row is sent.

### Can I filter by keyword or exclude topics?

Yes. `titleFilter` keeps packages whose name or title contains any listed term. `excludeKeyword` drops packages whose name, title or author contains any listed term. Both run locally after the Actor returns rows.

### Can I run it from GitHub Actions?

Yes. Use `benthepythondev00/bioconductor-packages-scraper-n8n-workflow@v1.0.0` with an Apify token, queries, optional filters, a state file and an output path. The Action writes a JSON array and a plain-text digest and exposes counts as step outputs.

### Which Bioconductor release does the Actor read?

Actor build 1.0.5 reads the 3.20 bioc package index JSON. Bioconductor released 3.24 on 19 December 2026. The workflow reports what the Actor returns; check the [Actor page](https://apify.com/benthepythondev/bioconductor-packages-scraper) for builds that read a newer index.

### Why use the HTTP Request node instead of the Apify n8n node?

The built-in HTTP Request node calls the synchronous `run-sync-get-dataset-items` endpoint and needs no community node install. The community Apify node has public reports of status polling failures and error output routing bugs ([n8n issue 46896](https://github.com/n8n-io/n8n/issues/46896), [n8n issue 28095](https://github.com/n8n-io/n8n/issues/28095)).

## Development

```bash
python3 -m unittest discover -s tests -v
node tests/workflow_code_harness.mjs
python3 scripts/generate_snapshot.py --check
```

The test suite validates the workflow structure, query splitting, input mapping, neverError response handling, Code node dedupe and change detection, local filters, package name sorting, state pruning, digest format, mock HTTP requests, the empty run path, the committed real run, the live Actor snapshot, docs and prohibited-link checks.

## Attribution

Built on the **Bioconductor Packages Scraper** Actor by benthepythondev on Apify: [https://apify.com/benthepythondev/bioconductor-packages-scraper](https://apify.com/benthepythondev/bioconductor-packages-scraper). Use the Actor page for the live input schema, output schema and pricing. Bioconductor package metadata belongs to the Bioconductor project and its package authors; check each package page for its license.
