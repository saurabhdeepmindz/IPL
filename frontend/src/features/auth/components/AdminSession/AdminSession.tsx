/**
 * @file    AdminSession.tsx
 * @module  Auth
 *
 * @description
 * The slots of the Administration frame that belong to the Login module. In plain words: hands the frame the company box, the workspace box and the Sign out item.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-04
 * @story          US-LGN04-006
 * @subtask        ST-LGN04-006-FE-02
 * @lld            LLD-EPIC-LGN-04 v0.2 §6.1
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
 * @pseudo-source  docs/modules/LGN/lld/EPIC-LGN-04/pseudo-code/src/features/auth/components/SessionWatcher.tsx
 * @lld-synced     v0.2
 * @status         built
 */
'use client';

import type { ReactNode } from 'react';
import { ShellSlotsProvider } from '@/components/layout/ShellSlots';
import { useSignOut } from '../../hooks/useSignOut';
import { CompanySwitcher } from '../CompanySwitcher';
import { WorkspaceSwitcher } from '../WorkspaceSwitcher';

/**
 * AdminSession.
 *
 * In plain words: wraps the Administration pages with the slots of the Login module.
 *
 * @epic      EPIC-LGN-04
 * @story     US-LGN04-006
 * @subtask   ST-LGN04-006-FE-02
 * @workflow  UF-04
 * @ac        AC-US-LGN04-006-02
 * @lld       LLD-EPIC-LGN-04 v0.2 §6.1
 * @status    built
 *
 * @param props.children The pages
 */
export function AdminSession({ children }: { children: ReactNode }) {
  const signOut = useSignOut();
  return (
    <ShellSlotsProvider companySwitcher={<CompanySwitcher />} workspaceSwitcher={<WorkspaceSwitcher />} onSignOut={signOut}>
      {children}
    </ShellSlotsProvider>
  );
}
