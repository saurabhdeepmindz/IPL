/**
 * @file    page.tsx
 * @module  App
 *
 * @description
 * The /signed-out address. In plain words: shows the signed out page.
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
 * @pseudo-source  docs/modules/LGN/lld/EPIC-LGN-04/pseudo-code/src/app/(public)/signed-out/page.tsx
 * @lld-synced     v0.2
 * @status         built
 */

import type { Metadata } from 'next';
import { SignedOutPage } from '@/features/auth/components/SignedOutPage';

export const metadata: Metadata = { title: 'Signed out' };

/**
 * SignedOutPageRoute.
 *
 * In plain words: the address `/signed-out`.
 *
 * @epic      EPIC-LGN-04
 * @story     US-LGN04-006
 * @subtask   ST-LGN04-006-FE-02
 * @workflow  UF-04
 * @lld       LLD-EPIC-LGN-04 v0.2 §6.1
 * @status    built
 */
export default function SignedOutPageRoute() {
  return <SignedOutPage />;
}
