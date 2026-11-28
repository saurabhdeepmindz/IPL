/**
 * @file    page.tsx
 * @module  App
 *
 * @description
 * Route `/users/usermanagement/[employeeCode]/edit`. In plain words: thin; the shell with its breadcrumb around UserEditRoute.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-25
 *
 * @story          US-ADM01-004
 * @subtask        ST-ADM01-004-FE-02
 * @lld            LLD-EPIC-ADM-01 v0.30 §6.3
 * @lld-file       docs/modules/ADM-A1/lld/EPIC-ADM-01/LLD-EPIC-ADM-01-Users-Roles-and-Permissions-v0.30.md
 * @pseudo-source  docs/modules/ADM-A1/lld/EPIC-ADM-01/pseudo-code/src/app/(admin)/users/[employeeCode]/edit/page.tsx
 * @lld-synced     v0.30
 * @status         built
 */
import { AdminShell } from '@/components/layout/AdminShell';
import { UserEditRoute } from '@/features/users/components/UserEditRoute';
import { ROUTES } from '@/constants/addressMap';

/**
 * Route file. In plain words: the shell with its breadcrumb around the edit form.
 *
 * @epic      EPIC-ADM-01
 * @story     US-ADM01-004
 * @subtask   ST-ADM01-004-FE-02
 * @frd       FR-043.1, FR-043.2, FR-043.3, FR-043.5, FR-042.5, FR-043.4
 * @workflow  AD-03
 * @screen    ADM-01
 * @ac        AC-US004-04
 * @lld       LLD-EPIC-ADM-01 v0.19 §6.3
 * @status    built
 *
 * @dependencies AdminShell, UserEditRoute
 *
 * @returns The page
 */
export default function Page({ params }: { params: Promise<{ employeeCode: string }> }) {
  return (
    <AdminShell breadcrumbs={[{ label: 'Administration', href: '/dashboard' }, { label: 'User Management', href: ROUTES.userList }, { label: 'Edit user' }]}>
      <UserEditRoute params={params} />
    </AdminShell>
  );
}
