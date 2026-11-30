/**
 * @file    cpu-load.js
 * @module  Test support
 *
 * @description
 * A busy machine on purpose. In plain words: burns the given number of processor cores for the given number of seconds, so that a test that only passes on a quiet computer shows its fault (DEF-TST-002).
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-30
 *
 * @defect  DEF-TST-002
 * @status  built
 *
 * Usage:  node tests/preflight/cpu-load.js <cores> <seconds>      (stops by itself; Ctrl+C stops it earlier)
 */
const { fork } = require('node:child_process');

if (process.argv[2] === 'burn') {
  const end = Date.now() + Number(process.argv[3]) * 1000;
  let x = 0;
  while (Date.now() < end) x += Math.sqrt(Math.random());
  process.exit(x < 0 ? 1 : 0);
} else {
  const cores = Math.max(1, Number(process.argv[2] || 2));
  const seconds = Math.max(1, Number(process.argv[3] || 60));
  for (let i = 0; i < cores; i += 1) fork(__filename, ['burn', String(seconds)]);
  process.stdout.write(`cpu-load: ${cores} cores for ${seconds} s\n`);
}
