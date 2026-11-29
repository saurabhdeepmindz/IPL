/**
 * @file           audit-inside-unit.spec.ts
 * @module         CommonModule
 *
 * @description
 * Source guard (Jest). Written before the code. In plain words: in the five services of the Admin module every audit entry for a change of business data is written inside the unit of work.
 *
 * @author         Deepmindz AMS team
 * @version        0.1.0
 * @since          2026-11-29
 *
 * @defect         DEF-SEC-004
 * @story          US-SEC01-013
 * @subtask        ST-SEC01-013-BE-02
 * @lld            LLD-EPIC-SEC-01 v0.10 §6.16
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
 * @pseudo-source  docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/libs/common/src/transaction/audit-inside-unit.spec.ts
 * @lld-synced     v0.10
 * @status         built
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(__dirname, '..', '..', '..');
const FILES = [
  'users/src/services/users-command.service.ts',
  'users/src/services/users-lifecycle.service.ts',
  'roles-and-permissions/src/services/roles.service.ts',
  'roles-and-permissions/src/services/role-assignment.service.ts',
  'roles-and-permissions/src/services/permission-matrix.service.ts',
];
/** Methods that write an audit entry on purpose outside a unit: the import writes it after all rows (one transaction per good row by design), and the one-time password is issued with its own audit entry (`sendPassword`). */
const EXCEPTIONS = ['finishImport', 'sendPassword'];

/**
 * @owasp A04 AC-SEC-PLT-46  (SC-A04-06)
 * Supporting test of TC-SEC01-013-S02: a method that records a change must run inside the unit of work.
 */
describe('the Admin services write the audit entry inside the unit of work (DEF-SEC-004)', () => {
  it.each(FILES)('%s', (file) => {
    const source = readFileSync(join(ROOT, file), 'utf8');
    const methods = source.split(/\n {2}(?:private |public )?async /).slice(1);
    const offenders = methods
      .filter((m) => m.includes('this.audit.recordChange('))
      .filter((m) => !EXCEPTIONS.includes(m.slice(0, m.indexOf('('))))
      .filter((m) => !m.includes('this.unit.run('))
      .map((m) => m.slice(0, m.indexOf('(')));
    expect(offenders).toEqual([]);
  });
});
