/**
 * @file    make-component-list.js
 * @module  Scripts
 *
 * @description
 * Component list. In plain words: reads the lock file and writes the list of every component of a release, direct and indirect, with its version and hash, in the standard inventory format (CycloneDX), in a file named with the release number.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-SEC-01
 * @story          US-SEC01-017
 * @subtask        ST-SEC01-017-IN-02
 * @lld            LLD-EPIC-SEC-01 v0.10 §6.20
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
 * @pseudo-source  docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/scripts/make-component-list.js
 * @lld-synced     v0.10
 * @owasp A06 AC-SEC-PLT-48  (SC-A06-03)
 * @status         built
 *
 * Run from `source-code/backend` (the pipeline stage `componentList` does this for each release):
 *   node scripts/make-component-list.js --release R24 [--out <folder>]
 * The file is `components-<release>.cdx.json` in the folder (default `component-lists`).
 */
const { mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const ROOT = join(__dirname, '..');

/** The value after a flag, or the fallback. */
function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

/** A package path of the lock file (node_modules/a/node_modules/@s/b) to its name (@s/b). */
function nameOf(path) {
  return path.split('node_modules/').pop();
}

/** The hash of the lock file entry (sha512-base64) as a CycloneDX hash, or none. */
function hashOf(integrity) {
  const [alg, b64] = String(integrity ?? '').split('-');
  const names = { sha512: 'SHA-512', sha384: 'SHA-384', sha256: 'SHA-256', sha1: 'SHA-1' };
  return names[alg] && b64 ? [{ alg: names[alg], content: Buffer.from(b64, 'base64').toString('hex') }] : [];
}

/** One component of the list. */
function component(path, pkg) {
  const full = nameOf(path);
  const scoped = full.startsWith('@');
  const [group, name] = scoped ? full.split('/') : [undefined, full];
  return {
    type: 'library',
    ...(group ? { group } : {}),
    name: scoped ? name : full,
    version: pkg.version,
    scope: pkg.dev || pkg.optional ? 'optional' : 'required',
    purl: `pkg:npm/${scoped ? `${encodeURIComponent(group)}/${name}` : full}@${pkg.version}`,
    hashes: hashOf(pkg.integrity),
  };
}

const release = arg('release', 'unreleased');
const out = arg('out', join(ROOT, 'component-lists'));
const lock = JSON.parse(readFileSync(join(ROOT, 'package-lock.json'), 'utf8'));
const components = Object.entries(lock.packages)
  .filter(([path, pkg]) => path && pkg.version)
  .map(([path, pkg]) => component(path, pkg));
const bom = {
  bomFormat: 'CycloneDX',
  specVersion: '1.5',
  version: 1,
  metadata: { timestamp: new Date().toISOString(), component: { type: 'application', name: lock.name ?? 'ams-backend', version: release } },
  components,
};
mkdirSync(out, { recursive: true });
const file = join(out, `components-${release}.cdx.json`);
writeFileSync(file, JSON.stringify(bom, null, 1));
process.stdout.write(`component list: ${components.length} components in ${file}\n`);
