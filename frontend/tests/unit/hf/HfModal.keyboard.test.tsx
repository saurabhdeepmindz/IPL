/**
 * @file    HfModal.keyboard.test.tsx
 * @module  Tests
 *
 * @description
 * Vitest cases of the keyboard use of the shared high-fidelity dialog (PA-14, R40 S73). In plain words: for the centred dialog, the wide dialog and the side drawer: the focus goes to the first field, Tab and Shift+Tab stay inside, Escape closes it and the focus goes back to the control that opened it. All dialogs of the Administration screens are built on this one component, so one parametrised file covers them.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-30
 *
 * @epic           EPIC-ADM-01
 * @story          US-ADM01-008
 * @subtask        ST-ADM01-008-FE-02
 * @lld            LLD-EPIC-ADM-01 v0.33 §6.8
 * @lld-file       docs/modules/ADM-A1/lld/EPIC-ADM-01/LLD-EPIC-ADM-01-Users-Roles-and-Permissions-v0.33.md
 * @status         built
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { HfModal } from '@/hf/HfModal';

function Host({ variant }: { variant: 'centred' | 'wide' | 'drawer' }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button data-testid="opener" onClick={() => setOpen(true)}>Open</button>
      <HfModal open={open} title="A dialog" onClose={() => setOpen(false)} drawer={variant === 'drawer'} wide={variant === 'wide'}
        footer={<button data-testid="foot-ok">Confirm</button>}>
        <input data-testid="field" aria-label="Field" />
      </HfModal>
    </>
  );
}

const inside = () => !!document.activeElement?.closest('[role="dialog"]');

describe.each(['centred', 'wide', 'drawer'] as const)('Keyboard use of the %s dialog (PA-14)', (variant) => {
  /** @tc TC-ADM01-008-K01 @story US-ADM01-008 @ac AC-US008-01 @subtask ST-ADM01-008-FE-02 */
  it(`K01 ${variant}: the focus goes to the first field when it opens`, async () => {
    const user = userEvent.setup();
    render(<Host variant={variant} />);
    await user.click(screen.getByTestId('opener'));
    expect(screen.getByTestId('field')).toHaveFocus();
  });

  /** @defect DEF-ADM-003 (expected failure until it is fixed) */
  /** @tc TC-ADM01-008-K02 @story US-ADM01-008 @ac AC-US008-01 @subtask ST-ADM01-008-FE-02 */
  it.fails(`K02 ${variant}: Tab and Shift+Tab never leave the dialog`, async () => {
    const user = userEvent.setup();
    render(<Host variant={variant} />);
    await user.click(screen.getByTestId('opener'));
    for (let i = 0; i < 6; i++) {
      await user.tab();
      expect(inside(), `after Tab ${i + 1}`).toBe(true);
    }
    for (let i = 0; i < 6; i++) {
      await user.tab({ shift: true });
      expect(inside(), `after Shift+Tab ${i + 1}`).toBe(true);
    }
  });

  /** @tc TC-ADM01-008-K03 @story US-ADM01-008 @ac AC-US008-01 @subtask ST-ADM01-008-FE-02 */
  it(`K03 ${variant}: Escape closes it`, async () => {
    const user = userEvent.setup();
    render(<Host variant={variant} />);
    await user.click(screen.getByTestId('opener'));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  /** @defect DEF-ADM-003 (expected failure until it is fixed) */
  /** @tc TC-ADM01-008-K04 @story US-ADM01-008 @ac AC-US008-01 @subtask ST-ADM01-008-FE-02 */
  it.fails(`K04 ${variant}: when it closes the focus goes back to the control that opened it`, async () => {
    const user = userEvent.setup();
    render(<Host variant={variant} />);
    await user.click(screen.getByTestId('opener'));
    await user.keyboard('{Escape}');
    expect(screen.getByTestId('opener')).toHaveFocus();
  });
});
