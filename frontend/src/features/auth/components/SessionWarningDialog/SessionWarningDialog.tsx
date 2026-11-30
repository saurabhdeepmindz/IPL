/**
 * @file    SessionWarningDialog.tsx
 * @module  Auth
 *
 * @description
 * The time-out warning (LGN-12, state "Warning"). In plain words: "Are you still there?" with the time left, a bar, Stay signed in and Sign out now.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-004
 * @subtask        ST-LGN04-004-FE-02
 * @screen         LGN-12
 * @lld            LLD-EPIC-LGN-04 v0.4 §6.1, §6.3
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.4.md
 * @pseudo-source  docs/modules/LGN/lld/EPIC-LGN-04/pseudo-code/src/features/auth/components/SessionWarningDialog.tsx
 * @lld-synced     v0.4
 * @status         built
 */
'use client';

import { useRef } from 'react';
import { hf } from '@/hf/hf';
import { useFocusTrap } from '@/lib/useFocusTrap';

/** mm:ss of a number of seconds. */
const clock = (s: number): string => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

/**
 * SessionWarningDialog.
 *
 * In plain words: the dialog that shows five minutes before the session ends. Focus is on Stay signed in; the dialog is announced to screen readers.
 *
 * @epic      EPIC-LGN-04
 * @story     US-LGN04-004
 * @subtask   ST-LGN04-004-FE-02
 * @workflow  UF-04
 * @screen    LGN-12
 * @ac        AC-US-LGN04-004-01, AC-US-LGN04-004-03
 * @lld       LLD-EPIC-LGN-04 v0.2 §6.1
 * @status    built
 *
 * @param props.secondsLeft Seconds until the session ends
 * @param props.totalSeconds The warning time, for the bar
 * @param props.quietMinutes Minutes without activity so far (default 25)
 * @param props.onStay Stay signed in
 * @param props.onSignOut Sign out now
 */
export function SessionWarningDialog(props: { secondsLeft: number; totalSeconds: number; quietMinutes?: number; onStay: () => void; onSignOut: () => void }) {
  const { secondsLeft, totalSeconds, quietMinutes = 25, onStay, onSignOut } = props;
  const box = useRef<HTMLDivElement>(null);
  useFocusTrap(box);
  const percent = Math.max(0, Math.min(100, Math.round((secondsLeft / Math.max(totalSeconds, 1)) * 100)));
  return (
    <div className="hf-scope">
      <div ref={box} tabIndex={-1} className={hf('scrim open')} role="alertdialog" aria-modal="true" aria-labelledby="session-warning-title" data-testid="session-warning">
        <div className={hf('modal')}>
          <div className={hf('modal-head')}>
            <h2 id="session-warning-title">Are you still there?</h2>
          </div>
          <div className={hf('modal-body')}>
            <p style={{ margin: '0 0 var(--spacing-md)' }}>
              You will be signed out in <b className={hf('mono')}>{clock(secondsLeft)}</b> because there has been no activity for {quietMinutes} minutes.
            </p>
            <div className={hf('bar warn')} style={{ height: 8 }}>
              <i style={{ width: `${percent}%` }} />
            </div>
          </div>
          <div className={hf('modal-foot')}>
            <button className={hf('btn btn-outline')} type="button" onClick={onSignOut} data-testid="session-sign-out-now">
              Sign out now
            </button>
            <button className={hf('btn btn-primary')} type="button" onClick={onStay} autoFocus data-testid="session-stay">
              Stay signed in
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
