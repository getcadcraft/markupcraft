#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
/**
 * The sheet number read from a title block is never a transformer vector group (FX.1118): the checks are in tools/markupcraft-test/titleblock-test.mjs,
 * which also runs on its own; this file makes them part of npm test.
 *
 *   node bin/test-markupcraft-titleblock.mjs
 */
import '../tools/markupcraft-test/titleblock-test.mjs';
