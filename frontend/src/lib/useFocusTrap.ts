/**
 * @file    useFocusTrap.ts
 * @module  Dialogs
 *
 * @description
 * The shared focus trap of a dialog (DEF-LGN-006, PA-14). In plain words: while the dialog is open Tab and Shift+Tab stay inside it, the focus goes in when it opens (unless it is already inside) and goes back to where it was when it closes. Escape is not handled here: each dialog decides.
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
 * @pseudo-source  docs/modules/LGN/lld/EPIC-LGN-04/pseudo-code/src/lib/useFocusTrap.ts
 * @lld-synced     v0.4
 * @status         built
 */
import { useEffect, type RefObject } from 'react';

/** What can take the focus (the same list as the UX4G `Modal`). */
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * useFocusTrap.
 *
 * In plain words: keeps the keyboard focus inside the element while it is shown and gives it back to the opener at the end.
 *
 * @epic      EPIC-LGN-04
 * @story     US-LGN04-004
 * @subtask   ST-LGN04-004-FE-04
 * @ac        AC-US-LGN04-004-03
 * @lld       LLD-EPIC-LGN-04 v0.4 §6.3
 * @status    built
 *
 * @param ref The dialog element (give it tabIndex -1 so it can hold the focus when it has nothing to focus)
 * @param active False switches the trap off (default true)
 */
export function useFocusTrap(ref: RefObject<HTMLElement | null>, active = true): void {
  useEffect(() => {
    const box = ref.current;
    if (!active || !box) return;
    const opener = document.activeElement as HTMLElement | null;
    if (!box.contains(document.activeElement)) (box.querySelector<HTMLElement>(FOCUSABLE) ?? box).focus();
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key !== 'Tab') return;
      const items = Array.from(box.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const here = document.activeElement;
      if (e.shiftKey && (here === first || !box.contains(here))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (here === last || !box.contains(here))) {
        e.preventDefault();
        first.focus();
      }
    };
    box.addEventListener('keydown', onKeyDown);
    return () => {
      box.removeEventListener('keydown', onKeyDown);
      opener?.focus?.();
    };
  }, [ref, active]);
}
