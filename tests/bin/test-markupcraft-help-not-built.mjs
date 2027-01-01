#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
/**
 * The two Help pages that say what MarkupCraft does not do ("What is not built yet" and "Coming from other markup software")
 * are written by hand, so a feature that arrives later can stay listed as missing. For each feature below: the app has it, no
 * statement of the two pages says it is missing, and the page where a reader looks for it links to the Help page about it.
 * The other Help pages that said the app cannot do something it does, or told how it once worked, are listed after them: the
 * statement is gone, and the page links to the one about the feature.
 * Also: every link of these pages leads to a page and a heading that exist, and every label they name is one the app shows.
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
      out.push(...line.split(/(?<=[.!?])\s+|(?<=\*\*)\s+/).filter((s) => DENIES.test(s)));
      continue;
    }
    const [first, ...rest] = line.slice(1, -1).split('|').map((c) => c.trim());
    if (/^-+$/.test(first)) continue;
    if (first === 'Not built yet') { notBuilt = true; continue; }
    if (notBuilt) out.push(first);
    else out.push(...rest.join(' ').split(/(?<=[.!?])\s+/).filter((s) => DENIES.test(s)).map((s) => first + ': ' + s));
  }
  return out;
}

// [the feature, the app has it, a statement that says it is missing, the page that links its topic, the topic]
const FEATURES = [
  ['a live session', /"teamwork": *true/.test(read('manifest.json')), /^(?!RFIs).*\b(shared|live)\b.*\bsessions?\b/i, 'coming-from', 'work-live'],
  ['your own columns in the list', button('list-columns'), /custom columns/i, 'coming-from', 'markups-list-and-export'],
  ['a workbook or PDF summary of the list', button('list-xlsx') && button('list-pdf'), /\b(workbook|pdf) summary/i, 'coming-from', 'markups-list-and-export'],
  ['angles', code.input.includes("C('tool.angle'"), /(?<!to any )\bangle\b/i, 'coming-from', 'calibrate-and-measure'],
  ['cut-outs', code.props.includes("t('hole.add')"), /\bcut-outs?\b(?!'s corners)/i, 'coming-from', 'calibrate-and-measure'],
  ['clouds round the changes', button('compare-cloud') && button('set-cloud'), /\bclouding\b|\bcloud(s|ed)? .*changes/i, 'coming-from', 'compare-revisions'],
  ['a list of what changed', button('changes-list'), /\blist of what changed\b/i, 'not-built-yet', 'what-changed-in-words'],
  ['picture and signature stamps', /'stamp\.picture'/.test(code.style) && /'stamp\.signature'/.test(code.style), /\b(image|picture|signature) stamps?\b/i, 'coming-from', 'stamps-and-notes'],
  ['a flattened copy', code.input.includes("A('save-flat')"), /\bflatten/i, 'coming-from', 'flatten'],
  ['layers', button('layer-new'), /\blayers?\b/i, 'coming-from', 'layers'],
  ['links between sheets', code.input.includes("A('batch-links')") && code.props.includes("t('props.link')"), /\b(hyper)?links? between sheets: not\b/i, 'coming-from', 'sheet-links'],
  ['pages that scroll with the wheel', button('page-mode'), /\bwheel\b.*\bscrolls?\b/i, 'coming-from', 'scroll-pages'],
  ['moving the toolbar', fs.existsSync(path.join(REPO, 'public_html/assets/scripts/app-toolbar-tear.js')), /\bmoving the toolbar\b/i, 'not-built-yet', 'common:arrange-panels'],
  ['measuring before the scale is set', /'scale\.nts\.value'/.test(code.units), /\bscale first\b/i, 'coming-from', 'calibrate-and-measure'],
];
for (const [name, has, says, page, topic] of FEATURES) {
  ok(has, `the app has ${name}`);
  for (const [slug, md] of Object.entries(PAGES)) {
    const wrong = missing(md).filter((s) => says.test(s));
    ok(!wrong.length, `${slug}.md does not call ${name} missing`, wrong);
  }
  ok(PAGES[page].includes(`](${topic.includes(':') ? topic : 'topic:' + topic}`), `${page}.md links to ${topic} for ${name}`);
}

// [the page, what the app does, that it does, the statement the page had, the topic it links to now]
const live = /"teamwork": *true/.test(read('manifest.json'));
const nameAfter = /!ST\.askedAuthor\) nameAfterFirst\(/.test(read('markupcraft.js')) && !/askAuthor/.test(read('tools-ui.js'));
const noScale = /'scale\.nts\.value'/.test(code.units) && /'scale\.nts\.status'/.test(read('tools-ui.js')) && !/calibrate_first/.test(read('tools-ui.js'));
const pointerPaste = /pasteAt: 'pointer'/.test(read('markupcraft.js'));
const CORRECTED = [
  ['save-the-marked-up-pdf', 'prints', code.input.includes("A('print-pages')"), /\bno print\b/i, 'pages-and-printing'],
  ['save-the-marked-up-pdf', 'saves a flattened copy', code.input.includes("A('save-flat')"), /\bno flatten/i, 'flatten'],
  ['getting-started', 'asks for the name after the first markup', nameAfter, /first time you pick/i, 'set-your-name'],
  ['set-your-name', 'asks for the name after the first markup', nameAfter, /first time you pick/i],
  ['getting-started', 'shares a live session', live, /review sessions.*not available/i, 'work-live'],
  ['statuses-and-replies', 'shares a live session', live, /no shared online session/i, 'work-live'],
  ['statuses-and-replies', 'pastes at the pointer', pointerPaste, /slightly offset|there is no merge/i, 'merge-markups'],
  ['several-files', 'pastes at the pointer', pointerPaste, /slightly offset/i],
  ['compare-revisions', 'lists what changed, words included', button('changes-list') && /newText: await words\(/.test(read('compare-ui.js')), /list of what changed.*not built/i, 'what-changed-in-words'],
  ['calibrate-and-measure', 'measures before the scale is set', noScale, /switches to \{\{ui:Calibrate|Calibrate this sheet first/i],
  ['troubleshooting', 'measures before the scale is set', noScale, /switched to \{\{ui:Calibrate|Calibrate this sheet first/i, 'calibrate-and-measure'],
  ['markup-types', 'measures before the scale is set', noScale, /\(needs a scale\)/i],
  ['open-a-plan-set', 'measures before the scale is set', noScale, /To measure, calibrate/i, 'calibrate-and-measure'],
  ['files', 'runs on the desktop and saves in place there', /host\.kind === 'desktop'/.test(read('files-ui.js')), /no desktop builds|^Saving is always/im],
  ['files', 'opens the sheets of a project bundle', read('files-ui.js').includes('list = await unbundle(list)') && code.ui.includes('.ccbundle'), /^Anything else is refused/im],
  ['troubleshooting', 'takes more than PDFs', /insertPicture\(f, /.test(read('keys-ui.js')) && code.ui.includes('.ccbundle'), /only PDFs open/i, 'files'],
  ['files', 'takes a picture dropped on a sheet', /insertPicture\(f, /.test(read('keys-ui.js')), /^Anything else is refused/im, 'stamps-and-notes'],
  ['files', 'reads BCF', code.ui.includes('data-bcf-file'), /^Anything else is refused/im, 'markups-list-and-export'],
  ['files', 'shares a live session', live, /no upload anywhere/i, 'work-live'],
  ['punch-list', 'puts a photo on a markup', read('props-thread-ui.js').includes("t('photo.add')"), /photos attached to items.*not built/i, 'statuses-and-replies'],
  ['punch-list', 'writes the punch list into the workbook', button('list-xlsx') && /punchRows\(/.test(read('summary.js')), /spreadsheet report.*not built/i],
  ['open-a-plan-set', 'reads the text on a scan', code.input.includes("A('ocr')"), /cannot read text/i, 'find-text'],
];
const ALL = { ...PAGES, 'what-changed-in-words': read('help/what-changed-in-words.md') };
for (const [page, does, has, said, topic] of CORRECTED) {
  const md = (ALL[page] ||= read(`help/${page}.md`));
  ok(has, `the app ${does}`);
  ok(!said.test(md), `${page}.md does not deny that the app ${does}`, md.match(said)?.[0]);
  if (topic) ok(md.includes('](topic:' + topic), `${page}.md links to ${topic}`);
}

// links: the page is there, and so is the heading (the anchor is made as the Help compiler makes it)
const anchor = (h) => h.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').slice(0, 120).replace(/^-+|-+$/g, '');
for (const [slug, md] of Object.entries(ALL)) {
  for (const [, kind, topic, hash] of md.matchAll(/\]\((topic|common):([a-z0-9-]+)(?:#([a-z0-9-]+))?\)/g)) {
    const file = topicFile(kind, topic), there = fs.existsSync(file);
    ok(there, `${slug}.md links to a page that exists`, topic);
    if (there && hash) ok([...fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n').matchAll(/^#{2,3} +(.+)$/gm)].some((m) => anchor(m[1]) === hash), `${slug}.md links to a heading that exists`, topic + '#' + hash);
  }
}

// labels: the words the app or the window around it shows ("Choose your layout" is on the lab build's first-start card, which this repository does not have)
const words = new Set();
for (const f of [path.join(APP, 'lang/en.json'), path.join(REPO, 'public_html/assets/lang/shell/en.json')]) {
  for (const v of Object.values(JSON.parse(fs.readFileSync(f, 'utf8')))) for (const w of typeof v === 'string' ? [v] : Object.values(v)) words.add(w);
}
for (const [slug, md] of Object.entries(ALL)) for (const [, label] of md.matchAll(/\{\{ui:([^}]+)\}\}/g)) if (label !== 'Choose your layout') ok(words.has(label), `${slug}.md names a label the app shows`, label);

console.log(`${fail ? 'FAILED' : 'ok'}: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
