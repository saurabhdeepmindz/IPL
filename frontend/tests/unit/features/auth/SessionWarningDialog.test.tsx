/**
 * @file    SessionWarningDialog.test.tsx
 * @module  Tests
 *
 * @description
 * Vitest cases of US-LGN04-004 (user gets a warning before the time-out and can stay signed in). In plain words: the dialog shows the time left, Stay signed in and Sign out now; the watcher asks the server for the time left, warns five minutes before the end, a stay restarts the clock, and an ended session ends the work.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-004
 * @subtask        ST-LGN04-004-FE-01
 * @lld            LLD-EPIC-LGN-04 v0.2 §6.1
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
 * @status         built
 */

import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionWarningDialog } from '@/features/auth/components/SessionWarningDialog';
import { SessionWatcher } from '@/features/auth/components/SessionWatcher';
import * as sessionApi from '@/features/auth/services/session-api.service';
import { ApiError } from '@/lib/errors';
import { clearAccessToken, setAccessToken } from '@/lib/token';
import { useSessionStore } from '@/store/session.store';

const push = vi.fn();
const replace = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, replace }), usePathname: () => '/dashboard' }));
const queryClientStub = { clear: vi.fn() };
vi.mock('@tanstack/react-query', async () => ({ ...(await vi.importActual<Record<string, unknown>>('@tanstack/react-query')), useQueryClient: () => queryClientStub }));

const status = (remainingSeconds: number) => ({ idleSeconds: 1800, warnSeconds: 300, remainingSeconds });
const ended = () => new ApiError(401, 'SESSION_ENDED', 'The session has ended');

describe('User gets a warning before the time-out and can stay signed in (US-LGN04-004)', () => {
  it('TC-LGN04-004-J01 the dialog shows the time left and both buttons', async () => {
    const stay = vi.fn();
    const out = vi.fn();
    render(<SessionWarningDialog secondsLeft={299} totalSeconds={300} onStay={stay} onSignOut={out} />);
    expect(screen.getByRole('alertdialog')).toHaveTextContent('04:59');
    await userEvent.click(screen.getByTestId('session-stay'));
    await userEvent.click(screen.getByTestId('session-sign-out-now'));
    expect(stay).toHaveBeenCalledTimes(1);
    expect(out).toHaveBeenCalledTimes(1);
  });

  describe('the watcher', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      push.mockClear();
      replace.mockClear();
      setAccessToken('tok');
      useSessionStore.setState({ status: 'signedIn', user: { userId: '', employeeCode: '10002', companyCode: 'IPL' }, landing: null });
    });
    afterEach(() => {
      vi.useRealTimers();
      vi.restoreAllMocks();
      clearAccessToken();
    });

    /** @tc TC-LGN04-004-J02 @story US-LGN04-004 @ac AC-US-LGN04-004-01 @subtask ST-LGN04-004-FE-01 In plain words: five minutes before the end the server is asked for the time left and the dialog shows. */
    it('TC-LGN04-004-J02 warns when the server says five minutes are left', async () => {
      const get = vi.spyOn(sessionApi, 'getSession').mockResolvedValueOnce(status(1800)).mockResolvedValueOnce(status(300));
      render(<SessionWatcher />);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
      expect(screen.queryByRole('alertdialog')).toBeNull();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1500 * 1000);
      });
      expect(get).toHaveBeenCalledTimes(2);
      expect(screen.getByRole('alertdialog')).toHaveTextContent('05:00');
      await act(async () => {
        await vi.advanceTimersByTimeAsync(3000);
      });
      expect(screen.getByRole('alertdialog')).toHaveTextContent('04:57');
    });

    /** @tc TC-LGN04-004-J03 @story US-LGN04-004 @ac AC-US-LGN04-004-02 @subtask ST-LGN04-004-FE-01 In plain words: if other calls kept the session alive meanwhile, the server says more time is left and no dialog shows. */
    it('TC-LGN04-004-J03 does not warn when the server says more time is left', async () => {
      vi.spyOn(sessionApi, 'getSession').mockResolvedValueOnce(status(1800)).mockResolvedValue(status(1700));
      render(<SessionWatcher />);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1500 * 1000);
      });
      expect(screen.queryByRole('alertdialog')).toBeNull();
    });

    /** @tc TC-LGN04-004-J04 @story US-LGN04-004 @ac AC-US-LGN04-004-03 @subtask ST-LGN04-004-FE-01 In plain words: Stay signed in calls keep-alive and closes the dialog. */
    it('TC-LGN04-004-J04 Stay signed in calls keep-alive and closes the dialog', async () => {
      vi.spyOn(sessionApi, 'getSession').mockResolvedValue(status(200));
      const keep = vi.spyOn(sessionApi, 'keepAlive').mockResolvedValue({ expiresInSeconds: 1800 });
      render(<SessionWatcher />);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
      expect(screen.getByRole('alertdialog')).toHaveTextContent('03:20');
      await act(async () => {
        screen.getByTestId('session-stay').click();
        await vi.advanceTimersByTimeAsync(0);
      });
      expect(keep).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('alertdialog')).toBeNull();
    });

    /** @tc TC-LGN04-004-J05 @story US-LGN04-004 @ac AC-US-LGN04-004-04 @subtask ST-LGN04-004-FE-01 In plain words: when the time runs out the server confirms the end and the browser leaves for the session-ended page. */
    it('TC-LGN04-004-J05 at the end the session-ended page opens', async () => {
      vi.spyOn(sessionApi, 'getSession').mockResolvedValueOnce(status(3)).mockRejectedValueOnce(ended());
      render(<SessionWatcher />);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(5000);
      });
      expect(replace).toHaveBeenCalledWith('/session-ended');
      expect(useSessionStore.getState().status).toBe('signedOut');
    });

    /** @tc TC-LGN04-004-J06 @story US-LGN04-004 @ac AC-US-LGN04-004-05 @subtask ST-LGN04-004-FE-01 In plain words: real activity tells the server (at most once a minute) so typing in a form keeps the session; no dialog is open then. */
    it('TC-LGN04-004-J06 user activity restarts the server clock at most once a minute', async () => {
      vi.spyOn(sessionApi, 'getSession').mockResolvedValue(status(1800));
      const keep = vi.spyOn(sessionApi, 'keepAlive').mockResolvedValue({ expiresInSeconds: 1800 });
      render(<SessionWatcher />);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
        window.dispatchEvent(new Event('keydown'));
      });
      expect(keep).not.toHaveBeenCalled();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(61_000);
        window.dispatchEvent(new Event('keydown'));
        window.dispatchEvent(new Event('keydown'));
        await vi.advanceTimersByTimeAsync(0);
      });
      expect(keep).toHaveBeenCalledTimes(1);
    });

    /** @tc TC-LGN04-004-J07 @story US-LGN04-004 @ac AC-US-LGN04-004-01 @subtask ST-LGN04-004-FE-01 In plain words: nobody signed in, nothing is watched. */
    it('TC-LGN04-004-J07 does nothing when nobody is signed in', async () => {
      useSessionStore.setState({ status: 'signedOut', user: null, landing: null });
      const get = vi.spyOn(sessionApi, 'getSession').mockResolvedValue(status(1800));
      render(<SessionWatcher />);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(5000);
      });
      expect(get).not.toHaveBeenCalled();
    });
  });
});
