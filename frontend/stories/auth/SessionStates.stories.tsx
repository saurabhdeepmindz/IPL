/**
 * @file    SessionStates.stories.tsx
 * @module  Storybook
 *
 * @description
 * Stories of the session screens. In plain words: the "session ended" page (LGN-12), the "signed out" page (LGN-13) and the time-out warning dialog, on fixed data so no story calls the network.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-004, US-LGN04-005, US-LGN04-006
 * @subtask        ST-LGN04-004-FE-03
 * @lld            LLD-EPIC-LGN-04 v0.2 §6.2
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
 * @lld-synced     v0.2
 * @status         built
 */

import type { Meta, StoryObj } from '@storybook/react';
import { expect, within } from 'storybook/test';
import { SessionEndedPage } from '@/features/auth/components/SessionEndedPage';
import { SessionWarningDialog } from '@/features/auth/components/SessionWarningDialog';
import { SignedOutPage } from '@/features/auth/components/SignedOutPage';
import '@/styles/hf-auth.css';
import '@/styles/hf-overrides.css';

const meta = { title: 'Auth/Session', parameters: { layout: 'fullscreen', nextjs: { appDirectory: true } } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** LGN-12: the session has ended after the idle time. */
export const SessionEnded: Story = {
  render: () => <SessionEndedPage />,
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByTestId('session-ended')).toHaveTextContent('Your session has ended');
  },
};

/** LGN-13: the user signed out. */
export const SignedOut: Story = {
  render: () => <SignedOutPage />,
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByTestId('signed-out')).toHaveTextContent('You have signed out');
  },
};

/** LGN-12, state "Warning": five minutes left. */
export const Warning: Story = {
  render: () => <SessionWarningDialog secondsLeft={299} totalSeconds={300} onStay={() => undefined} onSignOut={() => undefined} />,
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('alertdialog')).toHaveTextContent('04:59');
  },
};
