/**
 * @file    page.tsx
 * @module  App
 *
 * @description
 * Route `/users/rolemanagement/[roleId]`. In plain words: thin; shows RoleDetailPage in the shell.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-25
 *
 * @story          US-ADM01-013
 * @subtask        ST-ADM01-013-FE-02
 * @lld            LLD-EPIC-ADM-01 v0.30 §6.5
 * @lld-file       docs/modules/ADM-A1/lld/EPIC-ADM-01/LLD-EPIC-ADM-01-Users-Roles-and-Permissions-v0.30.md
 * @pseudo-source  docs/modules/ADM-A1/lld/EPIC-ADM-01/pseudo-code/src/app/(admin)/roles/[roleId]/page.tsx
 * @lld-synced     v0.30
 * @status         built
 */
import { AdminShell } from '@/components/layout/AdminShell';
import { RoleDetailRoute } from '@/features/roles/components/RoleDetailRoute';
import { ROUTES } from '@/constants/addressMap';

/**
 * Route file. In plain words: the shell with its breadcrumb around the role page.
 *
 * @epic      EPIC-ADM-01
 * @story     US-ADM01-013
 * @subtask   ST-ADM01-013-FE-02
 * @frd       FR-043.1, FR-043.2, FR-043.3, FR-043.5, FR-042.5, FR-043.4
 * @workflow  AD-03
 * @screen    ADM-02
 * @ac        AC-US013-01
 * @lld       LLD-EPIC-ADM-01 v0.19 §6.5
 * @status    built
 *
 * @dependencies AdminShell, RoleDetailRoute
 *
 * @returns The page
 */
export default function Page({ params }: { params: Promise<{ roleId: string }> }) {
  return (
    <AdminShell breadcrumbs={[{ label: 'Administration', href: '/dashboard' }, { label: 'Role Management', href: ROUTES.roleList }, { label: 'Role' }]}>
      <RoleDetailRoute params={params} />
    </AdminShell>
  );
}
