/**
 * @file    useIdleTimer.ts
 * @module  Auth
 *
 * @description
 * The idle timer. In plain words: asks the server how long the session has left, warns five minutes before the end, lets the user stay signed in, and tells the page when the session has ended. Real activity (a key or a tap) restarts the server clock at most once a minute; other calls restart it as well, so the browser always asks the server before it warns.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-004
 * @subtask        ST-LGN04-004-FE-01
 * @contract       API-SES-02, API-SES-03
 * @lld            LLD-EPIC-LGN-04 v0.2 §6.1
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
 * @pseudo-source  docs/modules/LGN/lld/EPIC-LGN-04/pseudo-code/src/features/auth/hooks/useIdleTimer.ts
 * @lld-synced     v0.2
 * @status         built
 */

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { getSession, keepAlive } from '../services/session-api.service';
import { announce } from '../utils/sessionBroadcast';

/** Real activity tells the server at most this often (milliseconds). */
const TOUCH_EVERY_MS = 60_000;
/** A failed read of the status is tried again after this (milliseconds). */
const RETRY_MS = 30_000;
const ACTIVITY = ['pointerdown', 'keydown', 'touchstart'] as const;

interface IdleTimer {
  /** Seconds left while the warning shows, otherwise null. */
  secondsLeft: number | null;
  /** The warning time in seconds (for the bar of the dialog). */
  warnSeconds: number;
  /** The minutes without activity before the warning (for the sentence of the dialog). */
  quietMinutes: number;
  /** Stay signed in. */
  stay: () => Promise<void>;
}

const isEnded = (e: unknown): boolean => (e as { code?: string })?.code === 'SESSION_ENDED';
const isNoClock = (e: unknown): boolean => (e as { code?: string })?.code === 'NO_SESSION_CLOCK';

/**
 * useIdleTimer.
 *
 * In plain words: runs the idle clock of the browser while somebody is signed in.
 *
 * @epic      EPIC-LGN-04
 * @story     US-LGN04-004
 * @subtask   ST-LGN04-004-FE-01
 * @workflow  UF-04
 * @contract  API-SES-02, API-SES-03
 * @ac        AC-US-LGN04-004-01, AC-US-LGN04-004-02, AC-US-LGN04-004-03, AC-US-LGN04-004-04, AC-US-LGN04-004-05
 * @lld       LLD-EPIC-LGN-04 v0.2 §6.1
 * @status    built
 *
 * @param options.enabled True while somebody is signed in
 * @param options.onEnded Called once when the server says the session is over
 * @returns The warning state and the stay function
 */
export function useIdleTimer(options: { enabled: boolean; onEnded: () => void }): IdleTimer {
  const { enabled, onEnded } = options;
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [times, setTimes] = useState({ warn: 300, idle: 1800 });
  const endedRef = useRef(onEnded);
  useEffect(() => {
    endedRef.current = onEnded;
  });
  const control = useRef<{ stay: () => Promise<void>; recheck: () => void }>({ stay: async () => undefined, recheck: () => undefined });

  useEffect(() => {
    if (!enabled) return undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let tick: ReturnType<typeof setInterval> | undefined;
    let warning = false;
    let warnSeconds = 300;
    let lastTouch = Date.now();
    let stopped = false;

    const clearTimers = () => {
      if (timer) clearTimeout(timer);
      if (tick) clearInterval(tick);
      timer = undefined;
      tick = undefined;
    };
    const ended = () => {
      clearTimers();
      warning = false;
      setSecondsLeft(null);
      if (!stopped) endedRef.current();
    };
    const apply = (remaining: number) => {
      if (stopped) return;
      clearTimers();
      if (remaining <= 0) {
        void verify();
      } else if (remaining <= warnSeconds) {
        warning = true;
        const until = Date.now() + remaining * 1000;
        setSecondsLeft(remaining);
        tick = setInterval(() => {
          const left = Math.ceil((until - Date.now()) / 1000);
          if (left <= 0) {
            clearTimers();
            void verify();
          } else {
            setSecondsLeft(left);
          }
        }, 1000);
      } else {
        warning = false;
        setSecondsLeft(null);
        timer = setTimeout(() => void verify(), (remaining - warnSeconds) * 1000);
      }
    };
    async function verify(): Promise<void> {
      try {
        const s = await getSession();
        warnSeconds = s.warnSeconds;
        setTimes({ warn: s.warnSeconds, idle: s.idleSeconds });
        try {
          sessionStorage.setItem('ams-idle-minutes', String(Math.round(s.idleSeconds / 60)));
        } catch {
          /* private window: the ended page uses its default */
        }
        apply(s.remainingSeconds);
      } catch (e) {
        if (isEnded(e)) ended();
        else if (!isNoClock(e) && !stopped) timer = setTimeout(() => void verify(), RETRY_MS);
      }
    }
    const touch = async () => {
      lastTouch = Date.now();
      try {
        const r = await keepAlive();
        apply(r.expiresInSeconds);
      } catch (e) {
        if (isEnded(e)) ended();
      }
    };
    const onActivity = () => {
      if (warning || Date.now() - lastTouch < TOUCH_EVERY_MS) return;
      void touch();
    };

    control.current = {
      stay: async () => {
        await touch();
        announce('stay');
      },
      recheck: () => void verify(),
    };
    for (const name of ACTIVITY) window.addEventListener(name, onActivity, { passive: true });
    void verify();
    return () => {
      stopped = true;
      clearTimers();
      for (const name of ACTIVITY) window.removeEventListener(name, onActivity);
    };
  }, [enabled]);

  const stay = useCallback(() => control.current.stay(), []);
  return { secondsLeft, warnSeconds: times.warn, quietMinutes: Math.round((times.idle - times.warn) / 60), stay };
}
