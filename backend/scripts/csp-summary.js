/**
 * @file    csp-summary.js
 * @module  Scripts
 *
 * @description
 * Weekly summary of the page-policy notes. In plain words: reads the log of one week and writes the file that lists what the policy would have blocked, so the owner can see whether a real source is missing from the policy before it is enforced.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-30
 *
 * @epic           EPIC-SEC-01
 * @story          US-SEC01-018
 * @subtask        ST-SEC01-018-BE-02
 * @lld            LLD-EPIC-SEC-01 v0.13 §6.23
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.13.md
 * @pseudo-source  docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/scripts/csp-summary.js
 * @lld-synced     v0.13
 * @owasp A05 AC-SEC-PLT-58  (SC-A05-01)
 * @status         built
 *
 * Usage (from backend/):
 *   node scripts/csp-summary.js --log <application log file> --out <folder> [--date YYYY-MM-DD] [--days 7]
 * The lines it reads look like: csp-report {"at":"<ISO time>","blockedUri":"...","documentUri":"...","violatedDirective":"..."}
 * Output: <folder>/CSP-REPORTS-<date>.md (the project keeps these in docs/reports/csp/).
 */
const fs = require('node:fs');
const path = require('node:path');

/** Sources that come from the browser or its add-ons, not from the application (listed as noise). */
const NOISE = ['chrome-extension', 'moz-extension', 'safari-extension', 'about', 'data', 'blob', 'webkit-masked-url', 'eval', 'inline'];

function args(argv) {
  const out = {};
  for (let i = 2; i < argv.length; i += 2) out[argv[i].replace(/^--/, '')] = argv[i + 1];
  return out;
}

/**
 * CspSummary.
 *
 * In plain words: groups the notes of the last days by blocked source and writes the summary.
 */
class CspSummary {
  /**
   * run.
   *
   * @param logFile The application log
   * @param outFolder The folder for the summary file
   * @param date The date written in the file name (today when not given)
   * @param days How many days back are counted (7 when not given)
   * @returns The path of the file that was written
   */
  static run(logFile, outFolder, date, days) {
    const day = date || new Date().toISOString().slice(0, 10);
    const since = Date.now() - Number(days || 7) * 86400000;
    const groups = new Map();
    let total = 0;
    for (const line of fs.readFileSync(logFile, 'utf8').split('\n')) {
      const at = line.indexOf('csp-report {');
      if (at === -1) continue;
      let note;
      try {
        note = JSON.parse(line.slice(at + 'csp-report '.length));
      } catch {
        continue;
      }
      if (!note.at || Date.parse(note.at) < since) continue;
      total += 1;
      const key = note.blockedUri + ' | ' + note.violatedDirective;
      const g = groups.get(key) || { source: note.blockedUri, rule: note.violatedDirective, count: 0, pages: new Set() };
      g.count += 1;
      g.pages.add(note.documentUri);
      groups.set(key, g);
    }
    const all = [...groups.values()].sort((a, b) => b.count - a.count);
    const isNoise = (s) => NOISE.some((n) => s.source === n || s.source.startsWith(n + ':') || s.source.startsWith(n + '-'));
    const real = all.filter((s) => !isNoise(s));
    const noise = all.filter(isNoise);
    const rows = (list) => list.map((s) => '| ' + s.source + ' | ' + s.rule + ' | ' + s.count + ' | ' + [...s.pages].join(', ') + ' |').join('\n');
    const head = '| Blocked source | Rule | Count | Pages |\n|---|---|---|---|\n';
    const verdict = real.length === 0
      ? 'Verdict: **no real source** in the notes of this period. If the previous period was also clean, the policy can be enforced (two clean weeks).'
      : 'Verdict: **' + real.length + ' real source(s)** would be blocked: ' + real.map((s) => s.source).join(', ') + '. Add what is needed to the policy list; the two clean weeks start again.';
    const md = [
      '# Page policy notes, week to ' + day,
      '',
      'Written by `scripts/csp-summary.js`. Notes counted: ' + total + ' (last ' + (days || 7) + ' days). Do not edit by hand.',
      '',
      verdict,
      '',
      '## Sources that look real',
      '',
      real.length ? head + rows(real) : 'None.',
      '',
      '## Noise (browser add-ons and browser-made sources)',
      '',
      noise.length ? head + rows(noise) : 'None.',
      '',
    ].join('\n');
    fs.mkdirSync(outFolder, { recursive: true });
    const file = path.join(outFolder, 'CSP-REPORTS-' + day + '.md');
    fs.writeFileSync(file, md, 'utf8');
    return file;
  }
}

if (require.main === module) {
  const a = args(process.argv);
  if (!a.log || !a.out) {
    process.stderr.write('usage: node scripts/csp-summary.js --log <file> --out <folder> [--date YYYY-MM-DD] [--days 7]\n');
    process.exit(2);
  }
  process.stdout.write(CspSummary.run(a.log, a.out, a.date, a.days) + '\n');
}

module.exports = { CspSummary };
