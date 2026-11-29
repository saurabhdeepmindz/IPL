/**
 * @file    SignedOutPage.tsx
 * @module  Auth
 *
 * @description
 * The "signed out" page (LGN-13). Says the session has ended on this device and gives the shared-computer tip.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-006
 * @subtask        ST-LGN04-006-FE-02
 * @screen         LGN-13
 * @lld            LLD-EPIC-LGN-04 v0.2 §6.1
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
 * @pseudo-source  docs/modules/LGN/lld/EPIC-LGN-04/pseudo-code/src/features/auth/components/SignedOutPage.tsx
 * @lld-synced     v0.2
 * @status         built
 */

import { hf } from '@/hf/hf';
import { HfIcon } from '@/hf/HfIcon';
import { AuthShell } from '../AuthShell';

/**
 * SignedOutPage.
 *
 * In plain words: The "signed out" page (LGN-13). Says the session has ended on this device and gives the shared-computer tip.
 *
 * @epic      EPIC-LGN-04
 * @story     US-LGN04-006
 * @subtask   ST-LGN04-006-FE-02
 * @workflow  UF-04
 * @screen    LGN-13
 * @ac        AC-US-LGN04-006-01
 * @lld       LLD-EPIC-LGN-04 v0.2 §6.1
 * @status    built
 */
export function SignedOutPage() {

  return (
    <AuthShell helpEmail="it.helpdesk@ipl.example">
      <div data-testid="signed-out">
        <span className={hf('big-ic ok')}>
          <HfIcon name="logout" />
        </span>
        <h1>You have signed out</h1>
        <p className={hf('sub')}>Your AMS session has ended on this device.</p>
        <div className={hf('alert info')} style={{ marginBottom: 'var(--spacing-xl)' }}>
          <span className={hf('ic')}>
            <HfIcon name="info" />
          </span>
          <div>
            <b>On a shared computer?</b>
            Close the browser too. If you used IPL single sign-on, you may still be signed in to other IPL applications.
          </div>
        </div>
        <a className={hf('btn btn-primary')} href="/login?reason=signedout" data-testid="signed-out-sign-in">
          Sign in again
        </a>

      </div>
    </AuthShell>
  );
}
