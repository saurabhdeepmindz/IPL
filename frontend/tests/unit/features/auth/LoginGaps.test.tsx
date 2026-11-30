/**
 * @file    LoginGaps.test.tsx
 * @module  Tests
 *
 * @description
 * Vitest cases of the Login gaps of the second test-case review (30 Nov 2026). In plain words: the sign-in page still shows both ways in when the settings call fails, an empty password and an empty reset e-mail say what is missing, and the session watcher follows a sign-out made in another tab while its warning is open.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-30
 *
 * @epic           EPIC-LGN-01
 * @story          US-LGN01-005
 * @subtask        ST-LGN01-005-FE-01
 * @lld            LLD-EPIC-LGN-01 v0.6 §6.4
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-01/LLD-EPIC-LGN-01-Sign-in-v0.6.md
 * @status         built
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ForgotPasswordPage } from '@/features/auth/components/ForgotPasswordPage';
import { SessionWatcher } from '@/features/auth/components/SessionWatcher';
import { SessionWarningDialog } from '@/features/auth/components/SessionWarningDialog';
import { SignInPage } from '@/features/auth/components/SignInPage';
import { signInSchema } from '@/features/auth/schemas/signInSchema';
import { authHttp } from '@/features/auth/services/auth.service';
import { useSessionStore } from '@/store/session.store';

const push = vi.hoisted(() => vi.fn());
const replace = vi.hoisted(() => vi.fn());
const handler = vi.hoisted(() => ({ current: null as null | ((m: string) => void) }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, replace }), useSearchParams: () => new URLSearchParams('') }));
vi.mock('@/features/auth/utils/sessionBroadcast', () => ({
  announce: vi.fn(),
  listen: (cb: (m: string) => void) => {
    handler.current = cb;
    return () => undefined;
  },
}));
vi.mock('@/features/auth/services/session-api.service', () => ({ getSession: vi.fn().mockResolvedValue({ remainingSeconds: 290, idleSeconds: 10, warnSeconds: 300, quietMinutes: 5 }), keepAlive: vi.fn(), signOutOnServer: vi.fn().mockResolvedValue(undefined) }));

const wrapper = (ui: React.ReactElement) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>{ui}</QueryClientProvider>);

describe('Login gaps (second test-case review)', () => {
  beforeEach(() => {
    push.mockReset();
    handler.current = null;
    vi.restoreAllMocks();
  });

  /** @tc TC-LGN01-005-V02 @story US-LGN01-005 @ac AC-US-LGN01-005-02 @subtask ST-LGN01-005-FE-01 */
  it('V02 an empty password says Enter your password', () => {
    const r = signInSchema.safeParse({ employeeCode: '10002', password: '' });
    expect(r.success).toBe(false);
    expect(r.success ? [] : r.error.issues.map((i) => i.message)).toContain('Enter your password');
  });

  /** @tc TC-LGN02-006-V02 @story US-LGN02-006 @ac AC-US-LGN02-006-01 @subtask ST-LGN02-006-FE-02 */
  it('V02 an empty reset e-mail says Enter your official e-mail', async () => {
    vi.spyOn(authHttp, 'get').mockResolvedValue({ data: { data: { ssoAvailable: true, idpMode: 'saml', helpdesk: { phone: '1', email: 'it@ipl.example', hours: 'x', placeholder: false } } } });
    const user = userEvent.setup();
    wrapper(<ForgotPasswordPage />);
    await user.type(screen.getByTestId('forgot-code'), '10002');
    await user.click(screen.getByTestId('forgot-submit'));
    expect(await screen.findByTestId('forgot-error-email')).toHaveTextContent('Enter your official e-mail');
  });

  /** @tc TC-LGN01-005-E04 @story US-LGN01-005 @ac AC-US-LGN01-005-01 @subtask ST-LGN01-005-FE-01 */
  it('E04 when the settings call fails the page still shows both ways in', async () => {
    vi.spyOn(authHttp, 'get').mockRejectedValue(new Error('network'));
    wrapper(<SignInPage />);
    expect(await screen.findByTestId('local-sign-in-form')).toBeInTheDocument();
    expect(await screen.findByTestId('sso-button')).toBeInTheDocument();
  });

  /** @tc TC-LGN04-004-E02 @story US-LGN04-004 @ac AC-US-LGN04-004-01 @subtask ST-LGN04-004-FE-01 */
  it('E02 a sign-out made in another tab closes the warning and shows the signed-out page', async () => {
    useSessionStore.getState().signIn({ userId: 'u', employeeCode: '10002', companyCode: 'IPL' });
    wrapper(<SessionWatcher />);
    await waitFor(() => expect(handler.current).not.toBeNull());
    handler.current?.('signed-out');
    await waitFor(() => expect(push).toHaveBeenCalledWith('/signed-out'));
    expect(useSessionStore.getState().status).not.toBe('signedIn');
  });
  /** @tc TC-LGN01-005-E07 @story US-LGN01-005 @ac AC-US-LGN01-005-01 @subtask ST-LGN01-005-FE-01 */
  it('E07 coming back to the sign-in page shows an empty password, and the field is masked', async () => {
    vi.spyOn(authHttp, 'get').mockResolvedValue({ data: { data: { ssoAvailable: false, idpMode: 'saml', helpdesk: { phone: '1', email: 'it@ipl.example', hours: 'x', placeholder: false } } } });
    const user = userEvent.setup();
    const first = wrapper(<SignInPage />);
    const field = await screen.findByTestId('password');
    expect(field).toHaveAttribute('type', 'password');
    await user.type(field, 'secret-pass');
    expect(field).toHaveValue('secret-pass');
    first.unmount();
    wrapper(<SignInPage />);
    expect(await screen.findByTestId('password')).toHaveValue('');
  });

  /** @tc TC-LGN01-005-E06 @story US-LGN01-005 @ac AC-US-LGN01-005-01 @subtask ST-LGN01-005-FE-01 */
  it('E06 the employee code the user chose to remember is filled in, and a bad stored value is ignored', async () => {
    vi.spyOn(authHttp, 'get').mockResolvedValue({ data: { data: { ssoAvailable: false, idpMode: 'saml', helpdesk: { phone: '1', email: 'it@ipl.example', hours: 'x', placeholder: false } } } });
    localStorage.setItem('ams-rem-code', '10002');
    const first = wrapper(<SignInPage />);
    await waitFor(() => expect(screen.getByTestId('employee-code')).toHaveValue('10002'));
    first.unmount();
    localStorage.setItem('ams-rem-code', '<script>');
    wrapper(<SignInPage />);
    expect(await screen.findByTestId('employee-code')).toHaveValue('');
    localStorage.removeItem('ams-rem-code');
  });

  /** @tc TC-LGN04-004-E03 @story US-LGN04-004 @ac AC-US-LGN04-004-03 @subtask ST-LGN04-004-FE-02 */
  it('E03 the warning dialog is a named alert dialog and both buttons work from the keyboard (the start focus is checked in the browser journey)', async () => {
    const stay = vi.fn();
    const out = vi.fn();
    const user = userEvent.setup();
    render(<SessionWarningDialog secondsLeft={240} totalSeconds={300} onStay={stay} onSignOut={out} />);
    const dialog = screen.getByRole('alertdialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAccessibleName('Are you still there?');
    screen.getByTestId('session-stay').focus();
    await user.keyboard('{Enter}');
    expect(stay).toHaveBeenCalledTimes(1);
    screen.getByTestId('session-sign-out-now').focus();
    await user.keyboard(' ');
    expect(out).toHaveBeenCalledTimes(1);
  });
});
