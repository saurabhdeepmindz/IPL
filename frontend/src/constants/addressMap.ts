/**
 * @file    addressMap.ts
 * @module  Routing
 *
 * @description
 * The addresses of the pages. In plain words: the one place that writes a page address (rule F18). The address follows the
 * menu: menu group, then page, then action or record. Old addresses are listed here and redirect to the new ones.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-28
 *
 * @source  built outside the LLD (release R20, structure rule F18)
 * @status  built
 */

/** The word of each page in the group "User & Access Management". */
const USERS = '/users/usermanagement';
const ROLES = '/users/rolemanagement';

/** Page addresses. Use these; never write a page address by hand. */
export const ROUTES = {
  dashboard: '/dashboard',
  chooseWork: '/choose-work',
  opening: '/choose-work/opening',
  userList: USERS,
  userNew: `${USERS}/new`,
  userImport: `${USERS}/import`,
  user: (employeeCode: string) => `${USERS}/${encodeURIComponent(employeeCode)}`,
  userEdit: (employeeCode: string) => `${USERS}/${encodeURIComponent(employeeCode)}/edit`,
  roleList: ROLES,
  roleNew: `${ROLES}/new`,
  role: (roleId: string) => `${ROLES}/${encodeURIComponent(roleId)}`,
  roleEdit: (roleId: string) => `${ROLES}/${encodeURIComponent(roleId)}/edit`,
  permissions: '/users/permissionmanagement',
} as const;

/** Old address (a `:name` is a record key) and the new address it redirects to. One row for each old page. */
export const LEGACY_ADDRESSES: ReadonlyArray<readonly [string, string]> = [
  ['/users', USERS],
  ['/users/new', `${USERS}/new`],
  ['/users/import', `${USERS}/import`],
  ['/users/:employeeCode', `${USERS}/:employeeCode`],
  ['/users/:employeeCode/edit', `${USERS}/:employeeCode/edit`],
  ['/roles', ROLES],
  ['/roles/new', `${ROLES}/new`],
  ['/roles/:roleId', `${ROLES}/:roleId`],
  ['/roles/:roleId/edit', `${ROLES}/:roleId/edit`],
  ['/permissions', '/users/permissionmanagement'],
  ['/landing/opening', '/choose-work/opening'],
];

/** The words that are pages under `/users`; they are never a record key. */
const PAGE_WORDS = new Set(['usermanagement', 'rolemanagement', 'permissionmanagement']);

/**
 * New address for an old one.
 *
 * In plain words: gives the address an old link should open, or null when the address is not an old one (a new address, an API path, any other page).
 */
export function legacyTarget(pathname: string): string | null {
  const parts = pathname.split('/').filter(Boolean);
  const [head, a, b, ...rest] = parts;
  if (rest.length > 0) return null;
  if (head === 'permissions' && parts.length === 1) return '/users/permissionmanagement';
  if (head === 'landing' && a === 'opening' && parts.length === 2) return ROUTES.opening;
  if (head === 'users' || head === 'roles') {
    const base = head === 'users' ? USERS : ROLES;
    if (head === 'users' && a && PAGE_WORDS.has(a)) return null;
    if (parts.length === 1) return base;
    if (head === 'users' && (a === 'new' || a === 'import') && parts.length === 2) return `${base}/${a}`;
    if (head === 'roles' && a === 'new' && parts.length === 2) return `${base}/new`;
    if (parts.length === 2) return `${base}/${a}`;
    if (parts.length === 3 && b === 'edit') return `${base}/${a}/edit`;
  }
  return null;
}
