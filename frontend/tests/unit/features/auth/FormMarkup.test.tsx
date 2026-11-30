/**
 * @file    FormMarkup.test.tsx
 * @module  Tests
 *
 * @description
 * Markup check of the forms that carry a code, a password or an e-mail address. In plain words: a form that has no method is sent as GET by the browser when the user submits it before the page scripts have run, and then the password stands in the address bar, in the history and in the logs; every such form must say method="post".
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-30
 *
 * @epic           EPIC-LGN-01
 * @story          US-LGN01-005
 * @subtask        ST-LGN01-005-FE-03
 * @defect         DEF-LGN-003
 * @owasp          A04 AC-SEC-PLT-20  (SC-A04-01)
 * @status         built
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const AUTH = join(process.cwd(), 'src', 'features', 'auth');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx$/.test(name) && !/\.(test|stories)\./.test(name) ? [path] : [];
  });
}

/** Every opening form tag in a file, from `<form` to the first `>` that is not inside braces. */
function formTags(text: string): string[] {
  const tags: string[] = [];
  let at = text.indexOf('<form');
  while (at !== -1) {
    let depth = 0;
    let end = at;
    for (; end < text.length; end += 1) {
      const c = text[end];
      if (c === '{') depth += 1;
      else if (c === '}') depth -= 1;
      else if (c === '>' && depth === 0 && text[end - 1] !== '=') break;
    }
    tags.push(text.slice(at, end + 1));
    at = text.indexOf('<form', end);
  }
  return tags;
}

describe('DEF-LGN-003 forms of the sign-in area', () => {
  /**
   * @tc        TC-LGN01-005-S01
   * @story     US-LGN01-005
   * @ac        AC-US-LGN01-005-01
   * @subtask   ST-LGN01-005-FE-03
   * @defect    DEF-LGN-003
   * @owasp     A04 AC-SEC-PLT-20  (SC-A04-01)
   * In plain words: every form of the sign-in area (sign-in, forgot password, set password, change temporary password, choose company) says method="post", so nothing sensitive can reach the address bar.
   */
  it('S01 every form says method post', () => {
    const files = sourceFiles(AUTH).filter((f) => readFileSync(f, 'utf8').includes('<form'));
    expect(files.length).toBeGreaterThanOrEqual(5);
    const missing: string[] = [];
    for (const file of files) {
      for (const tag of formTags(readFileSync(file, 'utf8'))) {
        if (!/method=["']post["']/.test(tag)) missing.push(file.replace(process.cwd(), '').replace(/\\/g, '/'));
      }
    }
    expect(missing, 'forms without method="post"').toEqual([]);
  });
});
