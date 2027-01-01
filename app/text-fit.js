/* SPDX-License-Identifier: Apache-2.0 */
/**
 * text-fit.js: the room the words of a text box or callout take, and where its box goes so that they stay on the sheet. No DOM.
 * One rule for words typed on the sheet (text-edit-ui.js), typed in Properties (props-ui.js) and added by an assistant (agents.js).
 */
import { roughBox } from './model.js';
import { wrapText, textWidth } from './font.js';
import { frame as textFrame, shapes } from './shapes.js';

export const isBox = (m) => m.type === 'text' || m.type === 'callout';

/** What the words of a text box or callout take up on the sheet, as drawn. The empty end of a wide box is not counted: it may hang over the edge. Nor are empty lines after the last word. `bare`: nor is its empty bottom. */
export function wordsBox(m, bare = false) {
  const it = shapes({ ...m, text: (m.text || '').replace(/\s+$/, '') }).find((x) => x.k === 'text'), f = textFrame(it.rot, it.box);
  const w = Math.min(f.W, 2 * it.pad + it.lines.reduce((a, l) => Math.max(a, textWidth(l, it.size, it.bold, it.face, it.italic)), 0));
  const h = Math.max(bare ? 0 : f.H, 2 * it.pad + it.size * (1 + (it.lines.length - 1) * it.lh));
  const far = [0, 1].map((i) => f.o[i] + f.u[i] * w + f.v[i] * h);
  return [Math.min(f.o[0], far[0]), Math.min(f.o[1], far[1]), Math.max(f.o[0], far[0]), Math.max(f.o[1], far[1])];
}

/**
 * Where a finished text box or callout goes so that its words stay on the sheet: { rect, moved, off: is part of them still off it }.
 * `placed` is where the person put it ([x0, y0, x1, y1]; a click is a point). Beside the sheet it stays there (wholly on the pasteboard
 * nothing of it is cut), and it is not moved back from an edge it was placed across. Half a point is no crossing: a saved file rounds.
 */
export function keepOnSheet(m, placed, page) {
  const words = wordsBox(m), bare = wordsBox(m, true), down = textFrame(m.rot || 0, m.rect).v, rect = [...m.rect];
  const beside = (b) => [0, 1].some((i) => b[i] > page[i + 2] || b[i + 2] < page[i]);
  if (beside(placed)) return { rect, moved: false, off: !beside(roughBox(m)) };
  let moved = false, off = false;
  for (const i of [0, 1]) {
    const lo = page[i], hi = page[i + 2], under = lo - words[i], over = words[i + 2] - hi;
    if (under <= 0.5 && over <= 0.5) continue;
    const fits = words[i + 2] - words[i] <= hi - lo && placed[i] >= lo - 0.5 && placed[i + 2] <= hi + 0.5;
    const by = under > 0 ? under : -over, tip = m.type === 'callout' && m.pts?.[0], j = 1 - i;
    // a callout moves only up or down as it reads, and never over what it points at (its box may be right above or below that)
    const covers = tip && (!down[i] || (tip[j] >= rect[j] && tip[j] <= rect[j + 2] && tip[i] >= words[i] + by && tip[i] <= words[i + 2] + by));
    if (!fits || covers) { off ||= bare[i] < lo - 0.5 || bare[i + 2] > hi + 0.5; continue; }
    rect[i] += by; rect[i + 2] += by;
    moved = true;
  }
  return { rect, moved, off };
}

/** The box of `m`, grown down as it reads when `text` needs more room than it has; it never gets smaller. */
export function grownBox(m, text) {
  const f = textFrame(m.rot || 0, m.rect);
  const pad = m.type === 'text' ? 3 : 4;
  const lines = wrapText(text, m.style.fontSize, f.W - 2 * pad, m.style.bold === true, m.style.face, m.style.italic === true);
  const need = m.style.fontSize + (lines.length - 1) * m.style.fontSize * 1.2 + 2 * pad + m.style.fontSize * 0.3;
  return need > f.H ? growDown(m, need) : m.rect;
}

/**
 * The box for new words in a markup that is wholly on the pasteboard: { rect, moved }. There it is a note, which never prints (`offPage`:
 * store.offPage); a box that grew down onto the sheet would make it a regular markup, so that one grows up as much instead, away from the
 * sheet. What cannot go up keeps the box it had: a callout that would cover what it points at, and a shape, which does not show its words.
 */
export function besideBox(m, text, offPage) {
  const rect = grownBox(m, text), tip = m.type === 'callout' && m.pts?.[0];
  if (offPage({ ...m, rect })) return { rect, moved: false };
  const up = m.rect.map((v, i) => v + (m.rect[(i + 2) % 4] - rect[(i + 2) % 4]));
  const covers = tip && [0, 1].every((i) => tip[i] >= up[i] && tip[i] <= up[i + 2]);
  return isBox(m) && !covers ? { rect: up, moved: true } : { rect: m.rect, moved: false };
}

function growDown(m, H) {
  const f = textFrame(m.rot || 0, m.rect);
  const [x0, y0, x1, y1] = m.rect;
  const dv = H - f.H;
  // extend along v (down on screen)
  if (f.v[1] === -1) return [x0, y0 - dv, x1, y1];
  if (f.v[1] === 1) return [x0, y0, x1, y1 + dv];
  if (f.v[0] === 1) return [x0, y0, x1 + dv, y1];
  return [x0 - dv, y0, x1, y1];
}
