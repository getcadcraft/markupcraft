#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
/**
 * The decimals a measurement label shows are a setting (FX.1121): the checks are in tools/markupcraft-test/units-decimals-test.mjs,
 * which also runs on its own; this file makes them part of npm test.
 *
 *   node bin/test-markupcraft-units-decimals.mjs
 */
import '../tools/markupcraft-test/units-decimals-test.mjs';
