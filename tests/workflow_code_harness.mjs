import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const workflow = JSON.parse(
  fs.readFileSync(path.join(root, 'workflows', 'bioconductor-package-monitor.json'), 'utf8')
);
const detectNode = workflow.nodes.find((item) => item.name === 'Detect package changes');
const splitNode = workflow.nodes.find((item) => item.name === 'Split search queries');
const httpNode = workflow.nodes.find((item) => item.name === 'Run Bioconductor Packages Scraper');
assert.ok(detectNode, 'workflow must contain the Detect package changes Code node');
assert.ok(splitNode, 'workflow must contain the Split search queries Code node');
assert.ok(httpNode, 'workflow must contain the Run Bioconductor Packages Scraper HTTP node');
const detectCode = detectNode.parameters.jsCode;
const splitCode = splitNode.parameters.jsCode;
const sampleRows = JSON.parse(
  fs.readFileSync(path.join(root, 'examples', 'real-run.json'), 'utf8')
);

const settings = {
  queries: 'genomics',
  maxResults: 5,
  titleFilter: '',
  excludeKeyword: '',
  stateDays: 90,
  slackWebhookUrl: 'https://hooks.slack.com/services/REPLACE/WITH/YOUR/WEBHOOK',
};

function runSplit(config) {
  const $ = (name) => {
    assert.equal(name, 'Set monitor settings');
    return { first: () => ({ json: config }) };
  };
  const fn = new Function('$', splitCode);
  return fn($);
}

function runDetect(input, staticData, config = settings, requests = [{ json: { query: 'genomics' } }]) {
  const $input = { all: () => input.map((json) => ({ json })) };
  const $getWorkflowStaticData = (scope) => {
    assert.equal(scope, 'global');
    return staticData;
  };
  const $ = (name) => {
    if (name === 'Set monitor settings') return { first: () => ({ json: config }) };
    if (name === 'Split search queries') return { all: () => requests };
    throw new Error(`unexpected node lookup: ${name}`);
  };
  const fn = new Function('$input', '$getWorkflowStaticData', '$', detectCode);
  return fn($input, $getWorkflowStaticData, $);
}

// Split node turns comma and newline separated queries into one Actor request per query.
const split = runSplit({
  queries: 'genomics, single-cell\ngenomics',
  maxResults: 7,
  titleFilter: 'single-cell',
  excludeKeyword: 'proteomics, deprecated',
  stateDays: 90,
  slackWebhookUrl: settings.slackWebhookUrl,
});
assert.equal(split.length, 2);
assert.equal(split[0].json.query, 'genomics');
assert.equal(split[1].json.query, 'single-cell');
assert.equal(split[0].json.maxResults, 7);
assert.equal(split[0].json.titleFilter, 'single-cell');
assert.equal(split[0].json.excludeKeyword, 'proteomics, deprecated');
assert.equal(split[0].json.stateDays, 90);
assert.equal(split[0].json.slackWebhookUrl, settings.slackWebhookUrl);
assert.throws(() => runSplit({ queries: ' , ', maxResults: 5 }), /at least one search query/i);
assert.throws(() => runSplit({ queries: 'x'.repeat(121), maxResults: 5 }), /120 characters/i);

// First run: every returned package is new, ranked by package name, with real facts.
const state = {};
let out = runDetect([sampleRows], state);
assert.equal(out.length, 1);
assert.equal(out[0].json.count, 5);
assert.equal(out[0].json.new_count, 5);
assert.equal(out[0].json.updated_count, 0);
assert.equal(out[0].json.subject, 'Bioconductor package monitor: 5 new');
assert.equal(out[0].json.slackWebhookUrl, settings.slackWebhookUrl);
const first = out[0].json.packages[0];
assert.equal(first.package, 'ChromSCape');
assert.equal(first.package_id, 1604);
assert.equal(first.title, 'Analysis of single-cell epigenomics datasets with a Shiny App');
assert.equal(first.author, 'Pacome Prompsy');
assert.equal(first.release, '213');
assert.equal(first.change_type, 'new');
assert.equal(first.search, 'genomics');
assert.equal(first.package_url, 'https://bioconductor.org/packages/release/bioc/html/ChromSCape.html');
assert.ok(out[0].json.digest.includes('1. ChromSCape (new)'));
assert.ok(out[0].json.digest.includes('query genomics | release 213'));
assert.ok(out[0].json.digest.includes('title: Analysis of single-cell epigenomics datasets with a Shiny App'));
assert.ok(out[0].json.digest.includes('author: Pacome Prompsy'));
assert.ok(out[0].json.digest.includes('https://bioconductor.org/packages/release/bioc/html/ChromSCape.html'));
assert.ok(out[0].json.digest.includes('Powered by https://apify.com/benthepythondev/bioconductor-packages-scraper'));
assert.equal(Object.keys(state.bioconductorPackagesSeen).length, 5);
const firstKey = 'genomics||ChromSCape';
assert.ok(state.bioconductorPackagesSeen[firstKey].first_seen);
assert.ok(state.bioconductorPackagesSeen[firstKey].last_seen);

// Second run with the same rows returns no items, so Slack and Sheets are skipped.
assert.deepEqual(runDetect([sampleRows], state), []);

// A title change is reported as updated with changed_fields and previous values.
const edited = sampleRows.map((row, index) => (
  index === 0 ? { ...row, title: 'Revised single-cell epigenomics toolkit' } : row
));
out = runDetect([edited], state);
assert.equal(out.length, 1);
assert.equal(out[0].json.count, 1);
assert.equal(out[0].json.updated_count, 1);
assert.equal(out[0].json.subject, 'Bioconductor package monitor: 1 updated');
assert.equal(out[0].json.packages[0].change_type, 'updated');
assert.deepEqual(out[0].json.packages[0].changed_fields, ['title']);
assert.equal(out[0].json.packages[0].previous.title, sampleRows[0].title);
assert.ok(out[0].json.digest.includes('updated: title'));
assert.deepEqual(runDetect([edited], state), []);

// An author change is reported as updated without losing prior values.
const reauthored = edited.map((row, index) => (
  index === 0 ? { ...row, author: 'Pacome Prompsy and New Maintainer' } : row
));
out = runDetect([reauthored], state);
assert.equal(out.length, 1);
assert.deepEqual(out[0].json.packages[0].changed_fields, ['author']);
assert.equal(out[0].json.packages[0].previous.author, 'Pacome Prompsy');
assert.ok(out[0].json.digest.includes('updated: author'));
assert.deepEqual(runDetect([reauthored], state), []);

// A release change is reported as updated.
const rereleased = reauthored.map((row, index) => (
  index === 0 ? { ...row, release: '214' } : row
));
out = runDetect([rereleased], state);
assert.deepEqual(out[0].json.packages[0].changed_fields, ['release']);
assert.equal(out[0].json.packages[0].previous.release, '213');

// A package_id change is reported as updated.
const renumbered = rereleased.map((row, index) => (
  index === 0 ? { ...row, package_id: 2604 } : row
));
out = runDetect([renumbered], state);
assert.deepEqual(out[0].json.packages[0].changed_fields, ['package_id']);
assert.equal(out[0].json.packages[0].previous.package_id, '1604');

// Local title filter and exclude keyword run before snapshot updates.
const titleFiltered = runDetect([sampleRows], {}, { ...settings, titleFilter: 'single-cell' });
assert.equal(titleFiltered.length, 1);
assert.equal(titleFiltered[0].json.count, 1);
assert.equal(titleFiltered[0].json.packages[0].package, 'ChromSCape');

const excluded = runDetect([sampleRows], {}, { ...settings, excludeKeyword: 'RNA-seq' });
assert.equal(excluded.length, 1);
assert.equal(excluded[0].json.count, 4);
assert.ok(excluded[0].json.packages.every((row) => !row.title.includes('RNA-seq')));

// Empty results, HTTP error objects, error markers and malformed rows are ignored.
assert.deepEqual(runDetect([{ status: 'no_results' }], {}), []);
assert.deepEqual(runDetect([{ error: { type: 'run-failed', message: 'Actor run did not succeed' } }], {}), []);
assert.deepEqual(runDetect([[]], {}), []);
assert.deepEqual(runDetect([[{ title: 'No package name' }]], {}), []);

// A single object response from the HTTP Request node is accepted.
out = runDetect([sampleRows[0]], {});
assert.equal(out.length, 1);
assert.equal(out[0].json.new_count, 1);

// Full-response items from the HTTP node (statusCode, headers, body) keep one item per query.
const fullState = {};
const withoutSearch = sampleRows.map(({ search, ...rest }) => rest);
const full = runDetect(
  [withoutSearch, withoutSearch.slice(0, 2)],
  fullState,
  { ...settings, queries: 'genomics, single-cell' },
  [{ json: { query: 'genomics' } }, { json: { query: 'single-cell' } }]
);
assert.equal(full.length, 1);
assert.equal(full[0].json.count, 7);
assert.equal(full[0].json.packages[0].search, 'genomics');
assert.ok(full[0].json.packages.some((row) => row.search === 'single-cell'));
assert.deepEqual(runDetect([{ statusCode: 400, headers: {}, body: { error: { type: 'run-failed' } } }], {}), []);
assert.deepEqual(runDetect([{ statusCode: 201, headers: {}, body: [] }], {}), []);

// Two queries return separate package entries and fall back to the request query.
const multiState = {};
const multi = runDetect(
  [
    { statusCode: 201, headers: {}, body: [{ ...sampleRows[0], search: 'genomics' }] },
    { statusCode: 201, headers: {}, body: [{ ...sampleRows[1], search: '' }] },
  ],
  multiState,
  { ...settings, queries: 'genomics, single-cell' },
  [{ json: { query: 'genomics' } }, { json: { query: 'single-cell' } }]
);
assert.equal(multi.length, 1);
assert.equal(multi[0].json.count, 2);
assert.equal(multi[0].json.packages[0].search, 'genomics');
assert.equal(multi[0].json.packages[1].search, 'single-cell');

// State entries older than 90 days are pruned.
const stale = Date.now() - 100 * 24 * 60 * 60 * 1000;
const staleState = {
  bioconductorPackagesSeen: {
    'old||OldPkg': {
      package: 'OldPkg',
      title: 'Old',
      search: 'old',
      last_seen: new Date(stale).toISOString(),
    },
  },
};
out = runDetect([sampleRows[0]], staleState);
assert.equal(out.length, 1);
assert.ok(!('old||OldPkg' in staleState.bioconductorPackagesSeen));
assert.ok('genomics||ChromSCape' in staleState.bioconductorPackagesSeen);

console.log('workflow code harness: all checks passed');
