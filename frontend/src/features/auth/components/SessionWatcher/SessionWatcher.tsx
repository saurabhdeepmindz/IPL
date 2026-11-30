/**
 * @file    SessionWatcher.tsx
 * @module  Auth
 *
 * @description
 * The session watcher. In plain words: mounted once at the top of the app; runs the idle timer while somebody is signed in, shows the warning, leaves for the "session ended" page when the server says so, and follows a sign-out made in another tab.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-004, US-LGN04-005, US-LGN04-006
 * @subtask        ST-LGN04-004-FE-01
 * @lld            LLD-EPIC-LGN-04 v0.2 §6.1
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
 * @pseudo-source  docs/modules/LGN/lld/EPIC-LGN-04/pseudo-code/src/features/auth/components/SessionWatcher.tsx
 * @lld-synced     v0.2
 * @status         built
 */
'use client';

import { useCallback, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { onSessionEnded } from '@/lib/session-ended.handler';
import { clearAccessToken, clearSessionMarker, markSigningOut } from '@/lib/token';
import { useSessionStore } from '@/store/session.store';
import { useIdleTimer } from '../../hooks/useIdleTimer';
import { useSessionEndedHandler } from '../../hooks/useSessionEndedHandler';
import { useSignOut } from '../../hooks/useSignOut';
import { listen } from '../../utils/sessionBroadcast';
import { SessionWarningDialog } from '../SessionWarningDialog';

/**
 * SessionWatcher.
 *
 * In plain words: watches the session of this browser. It renders nothing except the warning dialog.
 *
 * @epic      EPIC-LGN-04
 * @story     US-LGN04-004
 * @subtask   ST-LGN04-004-FE-01
 * @workflow  UF-04
 * @screen    LGN-12
 * @ac        AC-US-LGN04-004-01, AC-US-LGN04-005-03, AC-US-LGN04-006-03
 * @lld       LLD-EPIC-LGN-04 v0.2 §6.1
 * @status    built
 *
 * @dependencies useSessionStore, useIdleTimer, useSignOut, onSessionEnded
 */
export function SessionWatcher() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const signedIn = useSessionStore((s) => s.status === 'signedIn');
  const signOut = useSignOut();

  const ended = useCallback(() => {
    queryClient.clear();
    onSessionEnded((path) => router.replace(path), window.location.pathname);
  }, [queryClient, router]);

  // a call refused for a session that is over (the shared client) goes the same way
  useSessionEndedHandler();

  const { secondsLeft, warnSeconds, quietMinutes, stay } = useIdleTimer({ enabled: signedIn, onEnded: ended });

  // another tab signed out: this tab follows
  useEffect(
    () =>
      listen((message) => {
        if (message !== 'signed-out') return;
        markSigningOut(); // DEF-LGN-002 rule 4: the other tab follows a chosen sign-out the same way
        clearAccessToken();
        clearSessionMarker();
        useSessionStore.getState().signOut();
        queryClient.clear();
        router.push('/signed-out');
      }),
    [queryClient, router],
  );

  if (!signedIn || secondsLeft === null) return null;
  return <SessionWarningDialog secondsLeft={secondsLeft} totalSeconds={warnSeconds} quietMinutes={quietMinutes} onStay={() => void stay()} onSignOut={signOut} />;
}
