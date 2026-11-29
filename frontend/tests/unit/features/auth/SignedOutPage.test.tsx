/**
 * @file    SignedOutPage.test.tsx
 * @module  Tests
 *
 * @description
 * Vitest cases of US-LGN04-006 (user signs out and sees the signed-out page). In plain words: the page says "You have signed out" with the shared-computer tip and Sign in again; the sign-out ends the session on the server, clears the browser and goes to the page; other tabs follow.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-006
 * @subtask        ST-LGN04-006-FE-01
 * @lld            LLD-EPIC-LGN-04 v0.2 §6.1
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
 * @status         built
 */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, renderHook, screen, act } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SignedOutPage } from '@/features/auth/components/SignedOutPage';
import { useSignOut } from '@/features/auth/hooks/useSignOut';
import * as sessionApi from '@/features/auth/services/session-api.service';
import { clearAccessToken, getAccessToken, setAccessToken } from '@/lib/token';
import { useSessionStore } from '@/store/session.store';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, replace: vi.fn() }), usePathname: () => '/dashboard' }));

describe('User signs out and sees the signed-out page (US-LGN04-006)', () => {
  beforeEach(() => push.mockClear());
  afterEach(() => {
    vi.restoreAllMocks();
    clearAccessToken();
  });

  /** @tc TC-LGN04-006-J01 @story US-LGN04-006 @ac AC-US-LGN04-006-01 @subtask ST-LGN04-006-FE-01 In plain words: the page says "You have signed out", gives the shared-computer tip and Sign in again. */
  it('TC-LGN04-006-J01 shows the signed-out message, the tip and Sign in again', () => {
    render(<SignedOutPage />);
    expect(screen.getByTestId('signed-out')).toHaveTextContent('You have signed out');
    expect(screen.getByTestId('signed-out')).toHaveTextContent('On a shared computer?');
    expect(screen.getByTestId('signed-out-sign-in')).toHaveAttribute('href', '/login?reason=signedout');
  });

  /** @tc TC-LGN04-006-J02 @story US-LGN04-006 @ac AC-US-LGN04-006-02 @subtask ST-LGN04-006-FE-01 In plain words: signing out calls the server, then clears the token, the marker cookie, the store and the cache, and opens /signed-out. */
  it('TC-LGN04-006-J02 sign-out ends the session on the server and clears the browser', async () => {
    const server = vi.spyOn(sessionApi, 'signOutOnServer').mockResolvedValue(undefined);
    document.cookie = 'ams_session=1; Path=/';
    setAccessToken('tok');
    useSessionStore.setState({ status: 'signedIn', user: { userId: '', employeeCode: '10002', companyCode: 'IPL' }, landing: null });
    const qc = new QueryClient();
    qc.setQueryData(['me'], { x: 1 });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSignOut(), { wrapper });
    await act(async () => {
      result.current();
    });
    expect(server).toHaveBeenCalledTimes(1);
    expect(getAccessToken()).toBeNull();
    expect(document.cookie).not.toContain('ams_session');
    expect(useSessionStore.getState().status).toBe('signedOut');
    expect(qc.getQueryData(['me'])).toBeUndefined();
    expect(push).toHaveBeenCalledWith('/signed-out');
  });

  /** @tc TC-LGN04-006-J03 @story US-LGN04-006 @ac AC-US-LGN04-006-03 @subtask ST-LGN04-006-FE-01 In plain words: if the server cannot be reached the browser still signs out and says so on the page. */
  it('TC-LGN04-006-J03 a failed server call still signs out in the browser', async () => {
    vi.spyOn(sessionApi, 'signOutOnServer').mockRejectedValue(new Error('offline'));
    setAccessToken('tok');
    useSessionStore.setState({ status: 'signedIn', user: { userId: '', employeeCode: '10002', companyCode: 'IPL' }, landing: null });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSignOut(), { wrapper });
    await act(async () => {
      result.current();
    });
    expect(getAccessToken()).toBeNull();
    expect(push).toHaveBeenCalledWith('/signed-out');
  });
});
