/**
 * @file           mail-header.cleaner.spec.ts
 * @module         MailmanModule
 *
 * @description
 * Unit tests of the mail header cleaner (Jest). Written before the code. In plain words: a crafted recipient or subject cannot add a header or a recipient.
 *
 * @author         Deepmindz AMS team
 * @version        0.1.0
 * @since          2026-11-29
 *
 * @story          US-SEC01-015
 * @subtask        ST-SEC01-015-BE-02
 * @lld            LLD-EPIC-SEC-01 v0.10 §6.18
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
 * @pseudo-source  docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/libs/mailman/src/mail-header.cleaner.spec.ts
 * @lld-synced     v0.10
 * @status         built
 */

import { Mailman } from './mailman.service';
import { MailHeaderCleaner } from './mail-header.cleaner';
import { MESSAGE_NAMES } from './mail.types';

/**
 * @owasp A03 AC-SEC-PLT-43  (SC-A03-06)
 * Supporting unit tests of TC-SEC01-015-S01.
 */
describe('MailHeaderCleaner', () => {
  const lf = String.fromCharCode(10);
  const cr = String.fromCharCode(13);

  it('removes every line-break character and trims', () => {
    expect(MailHeaderCleaner.clean(`  Hello${cr}${lf}Bcc: x@y.zz${String.fromCharCode(0x2028)} `)).toBe('HelloBcc: x@y.zz');
  });

  it('refuses a recipient that is empty after cleaning', () => {
    expect(() => MailHeaderCleaner.recipient(`${cr}${lf}`)).toThrow('The recipient address is not valid');
    expect(MailHeaderCleaner.recipient(` a@b.co${lf}`)).toBe('a@b.co');
  });

  it('is used by Mailman: the transport gets a recipient and a subject without line breaks', async () => {
    const sent: Array<{ to: string; subject: string }> = [];
    const transport = { send: async (m: { to: string; subject: string }) => { sent.push(m); } };
    const mailman = new Mailman({ add: jest.fn() } as never, transport as never, { add: jest.fn() } as never);
    const name = MESSAGE_NAMES[0];
    mailman.useTemplates({ [name]: () => ({ subject: `Hi${cr}${lf}Bcc: x@y.zz`, text: 't', html: '<p>t</p>' }) } as never);
    await mailman.sendNow({ to: `a@b.co${lf}`, messageName: name, data: {} } as never, 1);
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe('a@b.co');
    expect(sent[0].subject).toBe('HiBcc: x@y.zz');
  });
});

/**
 * @owasp A08 AC-SEC-PLT-54  (SC-A08-06)
 * Supporting unit tests of TC-SEC01-015-S03: a job in the queue is plain data read from Redis and is checked before it is used.
 */
describe('Mailman.sendNow: crafted jobs', () => {
  const build = () => {
    const sent: unknown[] = [];
    const mailman = new Mailman({ add: jest.fn() } as never, { send: async (m: unknown) => { sent.push(m); } } as never, { add: jest.fn() } as never);
    mailman.useTemplates({ 'reset-link': () => ({ subject: 's', text: 't', html: '<p>t</p>' }) } as never);
    return { mailman, sent };
  };

  it.each(['constructor', '__proto__', 'toString', 'hasOwnProperty', 'unknown-message'])('refuses the message name %s and sends nothing', async (name) => {
    const { mailman, sent } = build();
    await expect(mailman.sendNow({ to: 'a@b.co', messageName: name, data: {} } as never, 1)).rejects.toThrow('No template for');
    expect(sent).toHaveLength(0);
  });

  it('refuses a recipient that is not an address, or not a string, and sends nothing', async () => {
    const { mailman, sent } = build();
    for (const to of ['not an address', 'a@b.co, c@d.ee', { toString: () => 'a@b.co' }, 42, null]) {
      await expect(mailman.sendNow({ to, messageName: 'reset-link', data: {} } as never, 1)).rejects.toThrow('The recipient address is not valid');
    }
    expect(sent).toHaveLength(0);
  });
});
