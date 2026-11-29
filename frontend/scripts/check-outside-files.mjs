/**
 * @file          check-outside-files.mjs
 * @module        Front-end checks
 *
 * @description
 * Outside-file check. In plain words: stops the build when a layout file names an outside script or style with no hash.
 *
 * @author        Deepmindz AMS team
 * @version       0.1.0
 * @since         2026-11-29
 *
 * @story         US-SEC01-016
 * @subtask       ST-SEC01-016-FE-02
 * @lld           LLD-EPIC-SEC-01 v0.10 §6.19
 * @lld-file      docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
 * @pseudo-source docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/scripts/check-outside-files.mjs
 * @lld-synced    v0.10
 * @status        built
 */

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** The text of `export const NAME = { ... }` (the object literal), or an empty string. */
function blockOf(text, name) {
  const start = text.indexOf(`export const ${name}`);
  if (start < 0) return '';
  const open = text.indexOf('{', start);
  const close = text.indexOf('}', open);
  return open < 0 || close < 0 ? '' : text.slice(open, close + 1);
}

/** Every .tsx file under a folder. */
function tsxFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return tsxFiles(full);
    return full.endsWith('.tsx') ? [full] : [];
  });
}

/**
 * OutsideFileCheck.
 *
 * In plain words: reads the layout files and the constants and reports any outside address that has no hash.
 *
 * @rtm
   *   epics:     EPIC-SEC-01
   *   stories:   US-SEC01-016
   *   workflows: none (platform)
   *   lld:       LLD-EPIC-SEC-01 v0.10 section 6.19
 * @owasp A08 AC-SEC-PLT-53  (SC-A08-05)
 */
export class OutsideFileCheck {
  constructor(root) {
    this.root = root;
  }

  /**
   * run.
   *
   * In plain words: scans the layout and constants files and returns 1 (with a message naming the file) when a hash is missing, otherwise 0.
   *
   * @epic      EPIC-SEC-01
   * @story     US-SEC01-016
   * @subtask   ST-SEC01-016-FE-02
   * @workflow  none (platform)
   * @lld       LLD-EPIC-SEC-01 v0.10 §6.19
   * @ac        AC-US-SEC01-016-01
   * @owasp A08 AC-SEC-PLT-53  (SC-A08-05)
   * @status    built
   */
  run() {
    const problems = [];
    for (const file of tsxFiles(path.join(this.root, 'src', 'app'))) {
      const tags = readFileSync(file, 'utf8').match(/<(?:link|Script|script)\b[\s\S]*?\/>/g) ?? [];
      for (const tag of tags.filter((t) => /UX4G_ASSETS|https?:\/\//.test(t))) {
        const where = `${path.relative(this.root, file)}: ${tag.replace(/\s+/g, ' ').slice(0, 70)}`;
        if (!/integrity=/.test(tag)) problems.push(`${where} ... an outside file has no integrity attribute`);
        if (!/crossOrigin=/.test(tag)) problems.push(`${where} ... an outside file has no crossOrigin attribute`);
      }
    }
    const constants = readFileSync(path.join(this.root, 'src', 'constants', 'ux4g.ts'), 'utf8');
    const integrity = blockOf(constants, 'UX4G_INTEGRITY');
    for (const m of blockOf(constants, 'UX4G_ASSETS').matchAll(/^\s*(\w+):/gm)) {
      if (!new RegExp(`${m[1]}:\\s*'sha384-[A-Za-z0-9+/=]{60,}'`).test(integrity)) problems.push(`src/constants/ux4g.ts: UX4G_ASSETS.${m[1]} has no sha384 value in UX4G_INTEGRITY`);
    }
    for (const p of problems) console.error(`check-outside-files: ${p}`);
    if (problems.length === 0) process.stdout.write('check-outside-files: every outside file has its hash' + String.fromCharCode(10));
    return problems.length === 0 ? 0 : 1;
  }
}

const here = path.dirname(fileURLToPath(import.meta.url));
if (process.argv[1] && path.resolve(process.argv[1]) === path.join(here, 'check-outside-files.mjs')) {
  process.exit(new OutsideFileCheck(path.resolve(process.argv[2] ?? path.join(here, '..'))).run());
}
