/**
 * @file    check-dependency-audit.js
 * @module  Scripts
 *
 * @description
 * Dependency audit check. In plain words: runs `npm audit` in the current folder and fails when a high or critical finding has a fix that needs no major version change; findings that need a major change are only listed (they are decisions of the owner, see the dependency update schedule).
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-30
 *
 * @epic           EPIC-SEC-01
 * @story          US-SEC01-009
 * @subtask        ST-SEC01-009-IN-05
 * @lld            LLD-EPIC-SEC-01 v0.10 §6.9
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
 * @pseudo-source  docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/scripts/check-dependency-audit.js
 * @lld-synced     v0.10
 * @owasp A06 AC-SEC-PLT-25  (SC-A06-01)
 * @status         built
 *
 * Run from a folder that holds a package.json and a lock file (the pipeline stage `dependencyAudit` does this for the back end and the front end):
 *   node scripts/check-dependency-audit.js
 */
const { spawnSync } = require('node:child_process');

const run = spawnSync('npm', ['audit', '--omit=dev', '--json'], { encoding: 'utf8', shell: true });
let data = {};
try {
  data = JSON.parse(run.stdout || '{}');
} catch {
  process.stderr.write('check-dependency-audit: the audit did not answer\n');
  process.exit(2);
}
const found = [];
const listed = [];
for (const [name, v] of Object.entries(data.vulnerabilities ?? {})) {
  if (v.severity !== 'high' && v.severity !== 'critical') continue;
  const fix = v.fixAvailable;
  const fixable = fix === true || (typeof fix === 'object' && fix !== null && fix.isSemVerMajor === false);
  (fixable ? found : listed).push(`${name} (${v.severity})`);
}
for (const item of listed) process.stdout.write(`check-dependency-audit: listed, needs a major change or has no fix: ${item}\n`);
for (const item of found) process.stderr.write(`check-dependency-audit: can be fixed without a major change: ${item}\n`);
process.stdout.write(`check-dependency-audit: ${found.length} to fix, ${listed.length} listed\n`);
process.exit(found.length === 0 ? 0 : 1);
