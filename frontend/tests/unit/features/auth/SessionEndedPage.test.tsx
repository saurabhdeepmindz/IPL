/**
 * @file    SessionEndedPage.test.tsx
 * @module  Tests
 *
 * @description
 * Vitest cases of US-LGN04-005 (user sees that the session has ended). In plain words: the page says the session has ended and why, offers Sign in again, and the 401 handler clears the session and goes to the page once, without a loop.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-005
 * @subtask        ST-LGN04-005-FE-01
 * @lld            LLD-EPIC-LGN-04 v0.2 §6.1
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
 * @status         built
 */

import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionEndedPage } from '@/features/auth/components/SessionEndedPage';
import { onSessionEnded } from '@/lib/session-ended.handler';
import { clearAccessToken, getAccessToken, setAccessToken } from '@/lib/token';
import { useSessionStore } from '@/store/session.store';

describe('User sees that the session has ended (US-LGN04-005)', () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(() => {
    vi.restoreAllMocks();
    clearAccessToken();
  });

  /** @tc TC-LGN04-005-J01 @story US-LGN04-005 @ac AC-US-LGN04-005-01 @subtask ST-LGN04-005-FE-01 In plain words: the page says "Your session has ended" with the idle time and a Sign in again link. */
  it('TC-LGN04-005-J01 shows the ended message and Sign in again', () => {
    render(<SessionEndedPage />);
    expect(screen.getByTestId('session-ended')).toHaveTextContent('Your session has ended');
    expect(screen.getByTestId('session-ended')).toHaveTextContent('30 minutes');
    expect(screen.getByTestId('session-ended-sign-in')).toHaveAttribute('href', '/login?reason=expired');
  });

  /** @tc TC-LGN04-005-J02 @story US-LGN04-005 @ac AC-US-LGN04-005-02 @subtask ST-LGN04-005-FE-01 In plain words: the page uses the idle time the session reported, when the browser knows it. */
  it('TC-LGN04-005-J02 uses the idle time the watcher saw', () => {
    sessionStorage.setItem('ams-idle-minutes', '45');
    render(<SessionEndedPage />);
    expect(screen.getByTestId('session-ended')).toHaveTextContent('45 minutes');
  });

  /** @tc TC-LGN04-005-J03 @tc TC-LGN04-005-E03 @story US-LGN04-005 @ac AC-US-LGN04-005-03 @subtask ST-LGN04-005-FE-01 In plain words: the handler clears the token and the session and goes to /session-ended, but not when the user was not signed in and not when already on that page. */
  it('TC-LGN04-005-J03 onSessionEnded clears the session and goes to the page once', () => {
    const go = vi.fn();
    setAccessToken('tok');
    useSessionStore.setState({ status: 'signedIn', user: { userId: '', employeeCode: '10002', companyCode: 'IPL' }, landing: null });
    onSessionEnded(go, '/dashboard');
    expect(getAccessToken()).toBeNull();
    expect(useSessionStore.getState().status).toBe('signedOut');
    expect(go).toHaveBeenCalledWith('/session-ended');
    go.mockClear();
    onSessionEnded(go, '/dashboard'); // no longer signed in: nothing to announce
    expect(go).not.toHaveBeenCalled();
    useSessionStore.setState({ status: 'signedIn' });
    onSessionEnded(go, '/session-ended'); // already there: no loop
    expect(go).not.toHaveBeenCalled();
    useSessionStore.setState({ status: 'signedIn' });
    onSessionEnded(go, '/login'); // a public page (the user opened the sign-in page on purpose): the browser forgets quietly
    expect(go).not.toHaveBeenCalled();
    expect(useSessionStore.getState().status).toBe('signedOut');
  });
});
