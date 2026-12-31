#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
/**
 * The two Help pages that say what MarkupCraft does not do ("What is not built yet" and "Coming from other markup software")
 * are written by hand, so a feature that arrives later can stay listed as missing. For each feature below: the app has it, no
 * statement of the two pages says it is missing, and the page where a reader looks for it links to the Help page about it.
 * Also: every link of the two pages leads to a page and a heading that exist, and every label they name is one the app shows.
 * A feature that leaves the app again fails here too: take its line out and put it back on the pages.
 *
 *   node bin/test-markupcraft-help-not-built.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP = path.join(REPO, 'public_html/assets/apps/markupcraft/dev');
let pass = 0, fail = 0;
const ok = (c, m, x) => { if (c) pass++; else { fail++; console.log('FAIL ' + m + (x !== undefined ? ' ' + JSON.stringify(x) : '')); } };
const read = (f) => fs.readFileSync(path.join(APP, f), 'utf8').replace(/\r\n/g, '\n');
const topicFile = (kind, slug) => path.join(kind === 'common' ? path.join(REPO, 'public_html/assets/help/common') : path.join(APP, 'help'), `${slug}.md`);

const PAGES = { 'not-built-yet': read('help/not-built-yet.md'), 'coming-from': read('help/coming-from.md') };
const code = { ui: read('ui.inc'), input: read('input-markupcraft.js'), props: read('props-ui.js'), style: read('props-style-ui.js'), units: read('units.js') };
const button = (act) => code.ui.includes(`data-act="${act}"`);

/** What a page says is missing: the first cell of a "Not built yet" row, and each sentence that denies something (in a table, with the row's first cell before it). */
const DENIES = /\b(not (built|available|possible)|no|never|cannot|needs? a scale first)\b/i;
function missing(md) {
  const out = [];
  let notBuilt = false;
  for (const line of md.replace(/^---\n[\s\S]*?\n---\n/, '').split('\n')) {
    if (!line.startsWith('|')) {
      notBuilt = false;
      out.push(...line.split(/(?<=[.!?])\s+|(?<=\*\*)\s+/).filter((s) => s.match(DENIES)));
      continue;
    }
    const [first, ...rest] = line.slice(1, -1).split('|').map((c) => c.trim());
    if (first.match(/^-+$/)) continue;
    if (first === 'Not built yet') { notBuilt = true; continue; }
    if (notBuilt) out.push(first);
    else out.push(...rest.join(' ').split(/(?<=[.!?])\s+/).filter((s) => s.match(DENIES)).map((s) => first + ': ' + s));
  }
  return out;
}

// [the feature, the app has it, a statement that says it is missing, the page that links its topic, the topic]
const FEATURES = [
  ['a live session', JSON.parse(read('manifest.json')).teamwork === true, /^(?!RFIs).*\b(shared|live)\b.*\bsessions?\b/i, 'coming-from', 'work-live'],
  ['your own columns in the list', button('list-columns'), /custom columns/i, 'coming-from', 'markups-list-and-export'],
  ['a workbook or PDF summary of the list', button('list-xlsx') && button('list-pdf'), /\b(workbook|pdf) summary/i, 'coming-from', 'markups-list-and-export'],
  ['angles', code.input.includes("C('tool.angle'"), /(?<!to any )\bangle\b/i, 'coming-from', 'calibrate-and-measure'],
  ['cut-outs', code.props.includes("t('hole.add')"), /\bcut-outs?\b(?!'s corners)/i, 'coming-from', 'calibrate-and-measure'],
  ['clouds round the changes', button('compare-cloud') && button('set-cloud'), /\bclouding\b|\bcloud(s|ed)? .*changes/i, 'coming-from', 'compare-revisions'],
  ['a list of what changed', button('changes-list'), /\blist of what changed\b/i, 'not-built-yet', 'what-changed-in-words'],
  ['picture and signature stamps', code.style.includes("'stamp.picture'") && code.style.includes("'stamp.signature'"), /\b(image|picture|signature) stamps?\b/i, 'coming-from', 'stamps-and-notes'],
  ['a flattened copy', code.input.includes("A('save-flat')"), /\bflatten/i, 'coming-from', 'flatten'],
  ['layers', button('layer-new'), /\blayers?\b/i, 'coming-from', 'layers'],
  ['links between sheets', code.input.includes("A('batch-links')") && code.props.includes('{ link: e.target.value'), /\b(hyper)?links? between sheets: not\b/i, 'coming-from', 'sheet-links'],
  ['pages that scroll with the wheel', button('page-mode'), /\bwheel\b.*\bscrolls?\b/i, 'coming-from', 'scroll-pages'],
  ['moving the toolbar', fs.existsSync(path.join(REPO, 'public_html/assets/scripts/app-toolbar-tear.js')), /\bmoving the toolbar\b/i, 'not-built-yet', 'common:arrange-panels'],
  ['measuring before the scale is set', code.units.includes("'scale.nts.value'"), /\bscale first\b/i, 'coming-from', 'calibrate-and-measure'],
];
for (const [name, has, says, page, topic] of FEATURES) {
  ok(has, `the app has ${name}`);
  for (const [slug, md] of Object.entries(PAGES)) {
    const wrong = missing(md).filter((s) => s.match(says));
    ok(!wrong.length, `${slug}.md does not call ${name} missing`, wrong);
  }
  ok(PAGES[page].includes(`](${topic.includes(':') ? topic : 'topic:' + topic}`), `${page}.md links to ${topic} for ${name}`);
}

// links: the page is there, and so is the heading (the anchor is made as the Help compiler makes it)
const anchor = (h) => h.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').slice(0, 120).replace(/^-+|-+$/g, '');
for (const [slug, md] of Object.entries(PAGES)) {
  for (const [, kind, topic, hash] of md.matchAll(/\]\((topic|common):([a-z0-9-]+)(?:#([a-z0-9-]+))?\)/g)) {
    const file = topicFile(kind, topic), there = fs.existsSync(file);
    ok(there, `${slug}.md links to a page that exists`, topic);
    if (there && hash) ok([...fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n').matchAll(/^#{2,3} +(.+)$/gm)].some((m) => anchor(m[1]) === hash), `${slug}.md links to a heading that exists`, topic + '#' + hash);
  }
}

// labels: the words the app or the window around it shows
const words = new Set();
for (const f of [path.join(APP, 'lang/en.json'), path.join(REPO, 'public_html/assets/lang/shell/en.json')]) {
  for (const v of Object.values(JSON.parse(fs.readFileSync(f, 'utf8')))) for (const w of typeof v === 'string' ? [v] : Object.values(v)) words.add(w);
}
for (const [slug, md] of Object.entries(PAGES)) for (const [, label] of md.matchAll(/\{\{ui:([^}]+)\}\}/g)) ok(words.has(label), `${slug}.md names a label the app shows`, label);

console.log(`${fail ? 'FAILED' : 'ok'}: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
