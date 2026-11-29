/**
 * @file    WorkspaceSwitcher.stories.tsx
 * @module  Storybook
 *
 * @description
 * Stories of the workspace switcher. In plain words: the "Workspace" box of the header for a user with two roles (a drop-down) and for a user with one role (a fixed label), on data held in the query client so no story calls the network.
 *
 * @author  Deepmindz AMS team
 * @version 1.0.0
 * @since   2026-11-29
 *
 * @epic    EPIC-LGN-05
 * @story   US-LGN05-002
 * @subtask ST-LGN05-002-FE-03
 * @status  built
 */
import type { Meta, StoryObj } from '@storybook/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { expect, userEvent, within } from 'storybook/test';
import { WorkspaceSwitcher } from '@/features/auth/components/WorkspaceSwitcher';
import type { MeProfile } from '@/features/auth/types/me.types';
import { useSessionStore } from '@/store/session.store';

const helpdesk = { phone: '1', email: 'it@ipl.example', hours: 'x', placeholder: false };
const two = [
  { code: 'INITIATOR', name: 'Initiator', route: '/landing/initiator' },
  { code: 'PROCESSOR', name: 'Processor', route: '/landing/inbox' },
];
const profileOf = (workspaces: typeof two): MeProfile => ({
  employeeCode: '10234',
  name: 'R. Sharma',
  department: null,
  designation: null,
  companies: [{ code: 'IPL', name: 'Indian Potash Limited', roles: workspaces.map((w) => w.name), landing: { role: workspaces[0].code, route: workspaces[0].route }, workspaces, lastWorkspace: null }],
  financialYears: [{ label: '2026-27', current: true }],
  context: { companyCode: 'IPL', financialYear: '2026-27', workspace: workspaces[0].code },
  helpdesk,
});

function withProfile(profile: MeProfile) {
  return function Decorator(Story: () => React.JSX.Element) {
    useSessionStore.setState({ status: 'signedIn', user: { userId: '', employeeCode: '10234', companyCode: 'IPL', financialYear: '2026-27', workspace: 'INITIATOR' }, landing: { role: 'INITIATOR', route: '/landing/initiator' } });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(['me'], profile);
    return (
      <QueryClientProvider client={client}>
        <Story />
      </QueryClientProvider>
    );
  };
}

const meta = {
  title: 'Auth/WorkspaceSwitcher',
  component: WorkspaceSwitcher,
  parameters: { layout: 'padded', nextjs: { appDirectory: true } },
} satisfies Meta<typeof WorkspaceSwitcher>;
export default meta;
type Story = StoryObj<typeof meta>;

/** Two roles: the box is a button; opening it lists both workspaces and marks the current one. */
export const TwoRoles: Story = {
  decorators: [withProfile(profileOf(two))],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByTestId('workspace-switcher'));
    await expect(canvas.getByTestId('workspace-INITIATOR')).toHaveAttribute('aria-current', 'true');
    await expect(canvas.getByTestId('workspace-PROCESSOR')).toBeInTheDocument();
  },
};

/** One role: a fixed label, no list. */
export const OneRole: Story = {
  decorators: [withProfile(profileOf([two[0]]))],
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByTestId('workspace-fixed')).toHaveTextContent('Initiator');
  },
};
