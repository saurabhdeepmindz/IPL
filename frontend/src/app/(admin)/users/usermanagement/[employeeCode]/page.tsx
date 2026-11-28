/**
 * @file    page.tsx
 * @module  Users
 *
 * @description
 * Route file. In plain words: the shell with its breadcrumb around the details page.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-25
 *
 * @story          US-ADM01-006
 * @subtask        ST-ADM01-006-FE-02
 * @lld            LLD-EPIC-ADM-01 v0.30 §6.3
 * @lld-file       docs/modules/ADM-A1/lld/EPIC-ADM-01/LLD-EPIC-ADM-01-Users-Roles-and-Permissions-v0.30.md
 * @pseudo-source  docs/modules/ADM-A1/lld/EPIC-ADM-01/pseudo-code/src/app/(admin)/users/[employeeCode]/page.tsx
 * @lld-synced     v0.30
 * @status         pseudo
 */

import { AdminShell } from '@/components/layout/AdminShell';
import { UserDetailRoute } from '@/features/users/components/UserDetailRoute';
import { ROUTES } from '@/constants/addressMap';

/**
 * Route file. In plain words: the shell with the breadcrumb Administration / User Management / details around the details page.
 *
 * @epic      EPIC-ADM-01
 * @story     US-ADM01-006
 * @subtask   ST-ADM01-006-FE-02
 * @frd       FR-042.1, FR-042.4
 * @workflow  AD-02
 * @screen    ADM-01
 * @contract  API-USR-03
 * @ac        AC-US006-01
 * @lld       LLD-EPIC-ADM-01 v0.30 §6.3
 * @status    pseudo
 *
 * @dependencies AdminShell, UserDetailRoute
 *
 * @returns The rendered output
 */
export default function Page({ params }: { params: Promise<{ employeeCode: string }> }) {
  return (
    <AdminShell breadcrumbs={[{ label: 'Administration', href: '/dashboard' }, { label: 'User Management', href: ROUTES.userList }, { label: 'User details' }]}>
      <UserDetailRoute params={params} />
    </AdminShell>
  );
}
