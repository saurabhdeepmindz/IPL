/**
 * @file    list-routes.js
 * @module  Scripts
 *
 * @description
 * Route lister. In plain words: starts each API without listening on a port, reads every controller route with its marks (public, session, permission, guards) and writes `rbac-out/routes-<app>.json`. The security tests read these files, so a new route can never be forgotten.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-SEC-01
 * @story          US-SEC01-000
 * @subtask        ST-SEC01-000-BE-03
 * @lld            LLD-EPIC-SEC-01 v0.2 §6.0
 * @lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.2.md
 * @status         built
 *
 * Run from `source-code/backend` after `npm run build:all`, with the same environment as the APIs (database and Redis must be reachable):
 *   node scripts/list-routes.js
 */
require('reflect-metadata');
const { mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { ModulesContainer, NestFactory } = require('@nestjs/core');

const ROOT = join(__dirname, '..');
const APPS = [
  { name: 'ams-apis', file: 'dist/apps/ams-apis/apps/ams-apis/src/module.js', cls: 'AmsApisModule', global: true },
  { name: 'auth-apis', file: 'dist/apps/auth-apis/apps/auth-apis/src/module.js', cls: 'AuthApisModule', global: true },
];
const METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'ALL', 'OPTIONS', 'HEAD'];
const KEYS = { public: 'ams:public-route', session: 'ams:session-route', permission: 'ams:require-permission' };

const joinPath = (...parts) => '/' + parts.map((p) => String(p ?? '').replace(/^\/+|\/+$/g, '')).filter(Boolean).join('/');

async function list(app) {
  const mod = require(join(ROOT, app.file))[app.cls];
  const nest = await NestFactory.create(mod, { logger: ['error'], abortOnError: false });
  await nest.init();
  const controllers = [...nest.get(ModulesContainer).values()].flatMap((m) => [...m.controllers.values()]);
  const rows = [];
  for (const wrapper of controllers) {
    const { instance, metatype } = wrapper;
    if (!instance || !metatype) continue;
    const base = Reflect.getMetadata('path', metatype) ?? '';
    const classGuards = (Reflect.getMetadata('__guards__', metatype) ?? []).map((g) => g.name);
    for (const name of Object.getOwnPropertyNames(Object.getPrototypeOf(instance))) {
      const handler = instance[name];
      if (name === 'constructor' || typeof handler !== 'function') continue;
      const method = Reflect.getMetadata('method', handler);
      if (method === undefined) continue;
      const own = Reflect.getMetadata('path', handler) ?? '/';
      const guards = [...classGuards, ...(Reflect.getMetadata('__guards__', handler) ?? []).map((g) => g.name)];
      const mark = (key) => Reflect.getMetadata(key, handler) ?? Reflect.getMetadata(key, metatype);
      const isPublic = mark(KEYS.public) === true;
      const permission = mark(KEYS.permission) ?? null;
      const session = mark(KEYS.session) === true;
      // both APIs deny by default: a route is protected unless it is marked public (auth-apis: or has a guard of its own, which the deny-by-default guard leaves to it)
      const protectedRoute = app.global ? !isPublic : guards.length > 0;
      rows.push({ app: app.name, method: METHODS[method] ?? String(method), path: joinPath(base, own), public: isPublic, session, permission, guards, protected: protectedRoute, handler: `${metatype.name}.${name}` });
    }
  }
  await nest.close();
  return rows.sort((a, b) => (a.path + a.method).localeCompare(b.path + b.method));
}

(async () => {
  mkdirSync(join(ROOT, 'rbac-out'), { recursive: true });
  for (const app of APPS) {
    const rows = await list(app);
    writeFileSync(join(ROOT, 'rbac-out', `routes-${app.name}.json`), JSON.stringify(rows, null, 1));
    console.log(`${app.name}: ${rows.length} routes, ${rows.filter((r) => !r.protected).length} without a guard`);
  }
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
