/**
 * @file    validation.pipe.spec.ts
 * @module  Tests
 *
 * @description
 * Jest cases of DEF-SEC-001 (a control character in a text field made the API answer 500). In plain words: the validation pipe refuses a control character (NUL and the other C0 characters, and DEL) in any text of a body or a query, wherever it sits, and names the field; tab, line break and ordinary text pass.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-SEC-01
 * @story          US-SEC01-002
 * @subtask        ST-SEC01-002-BE-02
 * @lld            LLD-EPIC-SEC-01 v0.3 §6
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.3.md
 * @status         built
 */

import { IsOptional, IsString } from 'class-validator';
import { AllFieldsValidationPipe } from './validation.pipe';
import { ValidationFailedException } from '../errors/validation-failed.exception';

class Item {
  @IsString() name!: string;
  @IsOptional() note?: string;
  @IsOptional() companies?: unknown;
}

const pipe = new AllFieldsValidationPipe();
const run = (value: unknown) => pipe.transform(value, { type: 'body', metatype: Item });
const fieldsOf = async (value: unknown): Promise<string[]> => {
  try {
    await run(value);
    return [];
  } catch (e) {
    return (e as ValidationFailedException).getResponse
      ? ((e as { fields?: { field: string }[] }).fields ?? ((e as ValidationFailedException).getResponse() as { error?: { fields?: { field: string }[] } }).error?.fields ?? []).map((f) => f.field)
      : [];
  }
};

describe('The validation pipe refuses control characters (DEF-SEC-001, AC-SEC-PLT-11)', () => {
  /** @tc TC-SEC01-002-J01 @story US-SEC01-002 @ac AC-SEC-PLT-11 @subtask ST-SEC01-002-BE-02 In plain words: a NUL character in a field is refused as a validation failure that names the field. */
  it('TC-SEC01-002-J01 a NUL character in a field is refused and the field is named', async () => {
    await expect(run({ name: 'a\u0000b' })).rejects.toBeInstanceOf(ValidationFailedException);
    expect(await fieldsOf({ name: 'a\u0000b' })).toEqual(['name']);
  });

  /** @tc TC-SEC01-002-J02 @story US-SEC01-002 @ac AC-SEC-PLT-11 @subtask ST-SEC01-002-BE-02 In plain words: the check reaches into nested objects and arrays and gives the path. */
  it('TC-SEC01-002-J02 a control character deep in the body is found and the path is given', async () => {
    expect(await fieldsOf({ name: 'ok', companies: [{ companyCode: 'IPL', note: 'x\u0007y' }] })).toEqual(['companies.0.note']);
  });

  /** @tc TC-SEC01-002-J03 @story US-SEC01-002 @ac AC-SEC-PLT-11 @subtask ST-SEC01-002-BE-02 In plain words: tab, line break and ordinary text pass, including unicode letters and the DEL-free text of other scripts. */
  it('TC-SEC01-002-J03 tab, line break and unicode text pass', async () => {
    const out = (await run({ name: 'Ravi\tKumar', note: 'line one\nline two \u0928\u092e\u0938\u094d\u0924\u0947' })) as Item;
    expect(out.name).toBe('Ravi\tKumar');
  });

  /** @tc TC-SEC01-002-J04 @story US-SEC01-002 @ac AC-SEC-PLT-11 @subtask ST-SEC01-002-BE-02 In plain words: DEL and the other C0 characters are refused too. */
  it('TC-SEC01-002-J04 DEL and other C0 characters are refused', async () => {
    for (const bad of ['\u007f', '\u0001', '\u001b', '\u000b']) await expect(run({ name: `x${bad}` })).rejects.toBeInstanceOf(ValidationFailedException);
  });
});
