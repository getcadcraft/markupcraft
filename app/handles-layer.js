/* SPDX-License-Identifier: Apache-2.0 */
/**
 * handles-layer.js: the color of a selected markup's outline and grips (0.15 VX.9, owner 2026-12-15). DOM-free.
 *
 *   readHandlesSetting(storage)               → true unless Settings > Global (cc-settings-global, handlesLayer) is off
 *   selectionPaint(store, m, on, bg, normal)  → the markup's layer color when the switch is on, the markup has a layer and the color shows on bg
 *                                               (contrast 3:1, handlecolor.js); else the normal handle color
 */
import { handleColor, handleMode } from './handlecolor.js';

export function readHandlesSetting(storage) {
  try { const g = JSON.parse(storage.getItem('cc-settings-global') || 'null'); return !(g && g.handlesLayer === false); } catch { return true; }
}

export function selectionPaint(store, m, on, bg, normal) {
  if (handleMode(on) !== 'layer' || !m?.layer) return normal;
  return handleColor(store.layerColor(m.layer), bg, normal);
}
