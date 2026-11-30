/**
 * @file    useFocusTrap.test.tsx
 * @module  Tests
 *
 * @description
 * Vitest cases of the shared focus trap (DEF-LGN-006, PA-14). In plain words: Tab at the last control goes to the first, Shift+Tab at the first goes to the last, the focus goes in when the dialog opens only if it is not already inside, and it goes back to the opener when the dialog closes.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-30
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-004
 * @subtask        ST-LGN04-004-FE-04
 * @defect         DEF-LGN-006
 * @lld            LLD-EPIC-LGN-04 v0.4 §6.3
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.4.md
 * @pseudo-source  docs/modules/LGN/lld/EPIC-LGN-04/pseudo-code/tests/unit/lib/useFocusTrap.test.tsx
 * @lld-synced     v0.4
 * @status         built
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { describe, expect, it } from 'vitest';
import { useFocusTrap } from '@/lib/useFocusTrap';

function Box({ empty = false }: { empty?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useFocusTrap(ref);
  return (
    <div ref={ref} data-testid="box" tabIndex={-1}>
      {!empty && (
        <>
          <button data-testid="first">First</button>
          <button data-testid="middle">Middle</button>
          <button data-testid="last">Last</button>
        </>
      )}
    </div>
  );
}

function Opener() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button data-testid="opener" onClick={() => setOpen(true)}>Open</button>
      {open && (
        <>
          <Box />
          <button data-testid="close" onClick={() => setOpen(false)}>Close outside</button>
        </>
      )}
    </>
  );
}

describe('Focus stays inside a dialog (DEF-LGN-006)', () => {
  /** @tc TC-LGN04-004-C01 @story US-LGN04-004 @ac AC-US-LGN04-004-03 @subtask ST-LGN04-004-FE-04 */
  it('C01 Tab at the last control goes to the first, Shift+Tab at the first goes to the last', async () => {
    const user = userEvent.setup();
    render(<Box />);
    screen.getByTestId('last').focus();
    await user.tab();
    expect(screen.getByTestId('first')).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByTestId('last')).toHaveFocus();
  });

  /** @tc TC-LGN04-004-C02 @story US-LGN04-004 @ac AC-US-LGN04-004-03 @subtask ST-LGN04-004-FE-04 */
  it('C02 the focus goes in when the dialog opens, unless it is already inside', () => {
    const { unmount } = render(<Box />);
    expect(screen.getByTestId('first')).toHaveFocus();
    unmount();
    function Prefocused() {
      const ref = useRef<HTMLDivElement>(null);
      useFocusTrap(ref);
      return (
        <div ref={ref}>
          <button data-testid="a">A</button>
          <button data-testid="b" autoFocus>B</button>
        </div>
      );
    }
    render(<Prefocused />);
    expect(screen.getByTestId('b')).toHaveFocus();
  });

  /** @tc TC-LGN04-004-C03 @story US-LGN04-004 @ac AC-US-LGN04-004-03 @subtask ST-LGN04-004-FE-04 */
  it('C03 closing the dialog gives the focus back to the opener', async () => {
    const user = userEvent.setup();
    render(<Opener />);
    await user.click(screen.getByTestId('opener'));
    expect(screen.getByTestId('first')).toHaveFocus();
    await user.click(screen.getByTestId('close'));
    expect(screen.getByTestId('opener')).toHaveFocus();
  });

  /** @tc TC-LGN04-004-C04 @story US-LGN04-004 @ac AC-US-LGN04-004-03 @subtask ST-LGN04-004-FE-04 */
  it('C04 a dialog with nothing to focus keeps the focus on itself and Tab does not leave', async () => {
    const user = userEvent.setup();
    render(<Box empty />);
    expect(screen.getByTestId('box')).toHaveFocus();
    await user.tab();
    expect(screen.getByTestId('box')).toHaveFocus();
  });
});
