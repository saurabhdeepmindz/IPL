'use client';

/**
 * @file    SessionEndedPage.tsx
 * @module  Auth
 *
 * @description
 * The "session ended" page (LGN-12). Says the session has ended, why, and offers Sign in again.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-005
 * @subtask        ST-LGN04-005-FE-02
 * @screen         LGN-12
 * @lld            LLD-EPIC-LGN-04 v0.2 §6.1
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
 * @pseudo-source  docs/modules/LGN/lld/EPIC-LGN-04/pseudo-code/src/features/auth/components/SessionEndedPage.tsx
 * @lld-synced     v0.2
 * @status         built
 */
'use client';

import { hf } from '@/hf/hf';
import { HfIcon } from '@/hf/HfIcon';
import { AuthShell } from '../AuthShell';

/** The idle time in minutes the session reported while it ran (30 when the browser does not know). */
function readIdleMinutes(): number {
  try {
    const n = Number(sessionStorage.getItem('ams-idle-minutes'));
    return n > 0 ? n : 30;
  } catch {
    return 30;
  }
}

/**
 * SessionEndedPage.
 *
 * In plain words: The "session ended" page (LGN-12). Says the session has ended, why, and offers Sign in again.
 *
 * @epic      EPIC-LGN-04
 * @story     US-LGN04-005
 * @subtask   ST-LGN04-005-FE-02
 * @workflow  UF-04
 * @screen    LGN-12
 * @ac        AC-US-LGN04-005-01, AC-US-LGN04-005-02
 * @lld       LLD-EPIC-LGN-04 v0.2 §6.1
 * @status    built
 */
export function SessionEndedPage() {
  const minutes = readIdleMinutes();
  return (
    <AuthShell helpEmail="it.helpdesk@ipl.example">
      <div data-testid="session-ended">
        <span className={hf('big-ic warn')}>
          <HfIcon name="clock" />
        </span>
        <h1>Your session has ended</h1>
        <p className={hf('sub')}>
          To protect IPL data, AMS signs you out after <b>{minutes} minutes</b> without activity. Changes you had not saved were not kept.
        </p>
        <a className={hf('btn btn-primary')} href="/login?reason=expired" data-testid="session-ended-sign-in">
          Sign in again
        </a>
        <p className={hf("muted")} style={{ fontSize: "var(--fs-1)", margin: "var(--spacing-lg) 0 0" }}>After you sign in, AMS opens your dashboard. Five minutes before the time-out, AMS warns you and lets you stay signed in.</p>
      </div>
    </AuthShell>
  );
}
