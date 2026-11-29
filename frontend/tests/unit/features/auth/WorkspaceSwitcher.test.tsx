/**
 * @file    WorkspaceSwitcher.test.tsx
 * @module  Tests
 *
 * @description
 * Vitest cases of US-LGN05-002 (workspace switcher in the header, menu by workspace, Opening page rows). In plain words: a user with two roles switches workspace from the header without signing out; a user with one role sees a fixed label; the menu follows the workspace; the Opening page lists the other workspaces.
 *
 * @author  Deepmindz AMS team
 * @version 1.0.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-05
 * @story          US-LGN05-002
 * @subtask        ST-LGN05-002-FE-01
 * @lld            LLD-EPIC-LGN-05 v0.1 §6
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-05/LLD-EPIC-LGN-05-Workspace-switcher-v0.1.md
 * @lld-synced     v0.1
 * @status         built
 */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminShell } from '@/components/layout/AdminShell';
import { ShellSlotsProvider } from '@/components/layout/ShellSlots';
import { LandingGate } from '@/features/auth/components/LandingGate';
import { WorkspaceSwitcher } from '@/features/auth/components/WorkspaceSwitcher';
import { authHttp } from '@/features/auth/services/auth.service';
import { api } from '@/lib/api-client';
import { clearAccessToken, getAccessToken, setAccessToken } from '@/lib/token';
import { useSessionStore } from '@/store/session.store';

const push = vi.fn();
const replace = vi.fn();
let path = '/landing/initiator';
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, replace }), usePathname: () => path }));

const helpdesk = { phone: '1', email: 'it@ipl.example', hours: 'x', placeholder: false };
const config = { data: { data: { ssoAvailable: true, idpMode: 'saml', helpdesk } } };
const years = [{ label: '2026-27', current: true }];
const two = [
  { code: 'INITIATOR', name: 'Initiator', route: '/landing/initiator' },
  { code: 'PROCESSOR', name: 'Processor', route: '/landing/inbox' },
];
const profileOf = (workspaces: typeof two, lastWorkspace: string | null) => ({
  employeeCode: '10234',
  name: 'R. Sharma',
  companies: [{ code: 'IPL', name: 'Indian Potash Limited', roles: workspaces.map((w) => w.name), landing: { role: workspaces[0].code, route: workspaces[0].route }, workspaces, lastWorkspace }],
  financialYears: years,
  context: { companyCode: 'IPL', financialYear: '2026-27', workspace: workspaces[0].code },
  helpdesk,
});
const switched = { workspace: { role: 'PROCESSOR', route: '/landing/inbox' }, accessToken: 'tok-ws', expiresIn: 900 };

const client = () => new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client()}>{children}</QueryClientProvider>;
const sessionOf = (role: string, route: string) =>
  useSessionStore.setState({ status: 'signedIn', user: { userId: '', employeeCode: '10234', name: 'R. Sharma', companyCode: 'IPL', financialYear: '2026-27', workspace: role }, landing: { role, route } });

describe('User switches workspace from the header (US-LGN05-002)', () => {
  beforeEach(() => {
    push.mockClear();
    replace.mockClear();
    path = '/landing/initiator';
    setAccessToken('tok');
    sessionOf('INITIATOR', '/landing/initiator');
    vi.spyOn(authHttp, 'get').mockResolvedValue(config);
    vi.spyOn(api, 'get').mockResolvedValue({ data: { data: profileOf(two, null) } });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    clearAccessToken();
  });

  /** @tc TC-LGN05-002-V01 @story US-LGN05-002 @ac AC-US-LGN05-002-01 @subtask ST-LGN05-002-FE-01 In plain words: a two-role user opens the list, chooses the other role, the call PUT /me/workspace is made, the new token is kept, the session store moves to the other workspace and the Opening page opens. */
  it('TC-LGN05-002-V01 choosing another workspace calls API-ME-03 and moves the session to it', async () => {
    const put = vi.spyOn(api, 'put').mockResolvedValue({ data: { data: switched } });
    const user = userEvent.setup();
    render(<WorkspaceSwitcher />, { wrapper });
    expect(await screen.findByTestId('workspace-switcher')).toHaveTextContent('Initiator');
    await user.click(screen.getByTestId('workspace-switcher'));
    await user.click(await screen.findByTestId('workspace-PROCESSOR'));
    await waitFor(() => expect(put).toHaveBeenCalledWith('/me/workspace', { roleCode: 'PROCESSOR' }));
    await waitFor(() => expect(useSessionStore.getState().user?.workspace).toBe('PROCESSOR'));
    expect(useSessionStore.getState().landing).toEqual({ role: 'PROCESSOR', route: '/landing/inbox' });
    expect(getAccessToken()).toBe('tok-ws');
    expect(push).toHaveBeenCalledWith('/choose-work/opening');
  });

  /** @tc TC-LGN05-002-V02 @story US-LGN05-002 @ac AC-US-LGN05-002-02 @subtask ST-LGN05-002-FE-01 In plain words: a user with one role sees a fixed label and cannot open a list. */
  it('TC-LGN05-002-V02 a user with one role sees a fixed label, no list', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: { data: profileOf([two[0]], null) } });
    render(<WorkspaceSwitcher />, { wrapper });
    const fixed = await screen.findByTestId('workspace-fixed');
    expect(fixed).toHaveTextContent('Initiator');
    expect(screen.queryByTestId('workspace-switcher')).not.toBeInTheDocument();
  });

  /** @tc TC-LGN05-002-V03 @story US-LGN05-002 @ac AC-US-LGN05-002-03 @subtask ST-LGN05-002-FE-01 In plain words: when the AMS API refuses the switch, the session and the token stay as they were and the user is told. */
  it('TC-LGN05-002-V03 a refused switch changes nothing and says so', async () => {
    vi.spyOn(api, 'put').mockRejectedValue({ isAxiosError: true, response: { status: 403, data: { error: { code: 'WORKSPACE_NOT_ALLOWED', message: 'No' } } } });
    const user = userEvent.setup();
    render(<WorkspaceSwitcher />, { wrapper });
    await user.click(await screen.findByTestId('workspace-switcher'));
    await user.click(await screen.findByTestId('workspace-PROCESSOR'));
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not switch/i);
    expect(useSessionStore.getState().user?.workspace).toBe('INITIATOR');
    expect(getAccessToken()).toBe('tok');
    expect(push).not.toHaveBeenCalled();
  });

  /** @tc TC-LGN05-002-V04 @story US-LGN05-002 @ac AC-US-LGN05-002-04 @subtask ST-LGN05-002-FE-01 In plain words: the menu follows the workspace: the Administrator workspace shows the Administrator items; any other workspace shows its own page and no Administrator items. */
  it('TC-LGN05-002-V04 the menu shows Administrator items only in the Administrator workspace', () => {
    sessionOf('ADMINISTRATOR', '/dashboard');
    path = '/dashboard';
    const { unmount } = render(<AdminShell breadcrumbs={[{ label: 'Administration' }]}><p>x</p></AdminShell>, { wrapper });
    expect(screen.getByRole('link', { name: 'User Management' })).toBeInTheDocument();
    unmount();
    sessionOf('INITIATOR', '/landing/initiator');
    path = '/landing/initiator';
    render(<AdminShell breadcrumbs={[{ label: 'Initiator' }]}><p>x</p></AdminShell>, { wrapper });
    expect(screen.queryByRole('link', { name: 'User Management' })).not.toBeInTheDocument();
    expect(screen.queryByText('Administration')).not.toBeInTheDocument();
    expect(within_menu()).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/landing/initiator');
  });

  /** @tc TC-LGN05-002-V05 @story US-LGN05-002 @ac AC-US-LGN05-002-05 @subtask ST-LGN05-002-FE-01 In plain words: the Financial year and Workspace boxes of the header show the session, not fixed text; the slot brings the switcher. */
  it('TC-LGN05-002-V05 the header chips read the session', () => {
    useSessionStore.setState({ user: { userId: '', employeeCode: '10234', name: 'R. Sharma', companyCode: 'IPL', financialYear: '2025-26', workspace: 'PROCESSOR' }, landing: { role: 'PROCESSOR', route: '/landing/inbox' } });
    render(<ShellSlotsProvider workspaceSwitcher={<WorkspaceSwitcher />}><AdminShell breadcrumbs={[{ label: 'x' }]}><p>x</p></AdminShell></ShellSlotsProvider>, { wrapper });
    expect(screen.getByText('FY 2025-26')).toBeInTheDocument();
    expect(screen.getAllByText('Processor').length).toBeGreaterThan(0);
  });

  /** @tc TC-LGN05-002-V06 @story US-LGN05-002 @ac AC-US-LGN05-002-06 @subtask ST-LGN05-002-FE-02 In plain words: the Opening page of a two-role user lists the other workspace and says it is the first sign-in when no workspace was saved. */
  it('TC-LGN05-002-V06 the Opening page lists the other workspaces and the first-sign-in note', async () => {
    render(<LandingGate />, { wrapper });
    const other = await screen.findByTestId('opening-other');
    expect(other).toHaveTextContent('Processor');
    expect(other).toHaveTextContent('no need to sign out');
    expect(screen.getByTestId('opening-note')).toHaveTextContent('First sign-in: first of your workspaces');
  });

  /** @tc TC-LGN05-002-V07 @story US-LGN05-002 @ac AC-US-LGN05-002-07 @subtask ST-LGN05-002-FE-02 In plain words: when the saved workspace is the one that opens, the note says "Last workspace you used"; a one-role user sees neither row. */
  it('TC-LGN05-002-V07 the note says Last workspace you used; one role shows no extra rows', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: { data: profileOf(two, 'INITIATOR') } });
    const first = render(<LandingGate />, { wrapper });
    expect(await screen.findByTestId('opening-note')).toHaveTextContent('Last workspace you used');
    first.unmount();
    vi.spyOn(api, 'get').mockResolvedValue({ data: { data: profileOf([two[0]], null) } });
    render(<LandingGate />, { wrapper });
    await screen.findByTestId('opening');
    expect(screen.queryByTestId('opening-other')).not.toBeInTheDocument();
    expect(screen.queryByTestId('opening-note')).not.toBeInTheDocument();
  });
});

/** The menu entries of the sidebar (links inside the layout menu). */
function within_menu(): HTMLElement[] {
  return Array.from(screen.getByTestId('layout-menu').querySelectorAll('a'));
}
