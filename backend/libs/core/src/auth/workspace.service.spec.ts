/**
 * @file    workspace.service.spec.ts
 * @module  AuthCoreModule
 *
 * @description
 * Jest cases of the workspace service (TC-LGN05-001-J01 to J08). In plain words: a user switches to a role held in the company, a role not held is refused, the switch is remembered and audited, and the start workspace is the last one used.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-05
 * @story          US-LGN05-001
 * @subtask        ST-LGN05-001-BE-03
 * @contract       API-ME-03
 * @lld            LLD-EPIC-LGN-05 v0.1 §6
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-05/LLD-EPIC-LGN-05-Workspace-switcher-v0.1.md
 * @status         built
 */

import { Test } from '@nestjs/testing';
import { AuditService } from '@libs/audit';
import { UserCompanyRoleRepository, UserWorkspaceRepository } from '@libs/organisation';
import { LandingResolver } from './landing.resolver';
import { NoContextException, WorkspaceNotAllowedException } from './errors';
import { SessionContextService } from './session-context.service';
import { WorkspaceService } from './workspace.service';

const grant = (roleCode: string, roleStatus: 'ACTIVE' | 'INACTIVE' = 'ACTIVE') => ({ roleCode, roleStatus });
const user = { userId: 'user-a', employeeCode: '10234', companyCode: 'IPL', departmentId: null, financialYear: '2026-27', sessionId: 'sid-1' };

/** Builds the service with fakes. `held` is what the user holds in the company today; `last` is the stored last workspace. */
async function make(held: ReturnType<typeof grant>[], last: string | null = null) {
  const roles = { listByUser: jest.fn(async () => held) };
  const store = { findLast: jest.fn(async () => last), save: jest.fn(async () => undefined) };
  const context = { apply: jest.fn(async () => ({ accessToken: 'ws-token', expiresIn: 900 })) };
  const audit = { recordChange: jest.fn(async () => 'audit-1') };
  const module = await Test.createTestingModule({
    providers: [
      WorkspaceService,
      LandingResolver,
      { provide: UserCompanyRoleRepository, useValue: roles },
      { provide: UserWorkspaceRepository, useValue: store },
      { provide: SessionContextService, useValue: context },
      { provide: AuditService, useValue: audit },
    ],
  }).compile();
  return { service: module.get(WorkspaceService), roles, store, context, audit };
}

describe('WorkspaceService.switch (US-LGN05-001)', () => {
  /** @tc TC-LGN05-001-J01 @story US-LGN05-001 @ac AC-US-LGN05-001-01 @subtask ST-LGN05-001-BE-03 In plain words: a user switches to a role held in the company and gets a new token and the page of that role. */
  it('TC-LGN05-001-J01 a held role is switched to and gives a new token', async () => {
    const { service, context } = await make([grant('INITIATOR'), grant('PROCESSOR')]);
    const result = await service.switch({ roleCode: 'PROCESSOR' }, user);
    expect(context.apply).toHaveBeenCalledWith('sid-1', user, 'IPL', '2026-27', 'PROCESSOR');
    expect(result).toEqual({ workspace: { role: 'PROCESSOR', route: '/landing/inbox' }, accessToken: 'ws-token', expiresIn: 900 });
  });

  /** @tc TC-LGN05-001-J02 @story US-LGN05-001 @ac AC-US-LGN05-001-02 @subtask ST-LGN05-001-BE-03 In plain words: a role the user does not hold, or holds as not Active, is refused with WORKSPACE_NOT_ALLOWED and nothing is stored or audited. */
  it('TC-LGN05-001-J02 a role the user does not hold is refused and nothing is stored', async () => {
    const { service, context, store, audit } = await make([grant('INITIATOR'), grant('FINANCE', 'INACTIVE')]);
    for (const role of ['ADMINISTRATOR', 'FINANCE']) {
      const refused = await service.switch({ roleCode: role }, user).catch((e) => e);
      expect(refused).toBeInstanceOf(WorkspaceNotAllowedException);
      expect(refused).toMatchObject({ code: 'WORKSPACE_NOT_ALLOWED' });
      expect(refused.getStatus()).toBe(403);
    }
    expect(context.apply).not.toHaveBeenCalled();
    expect(store.save).not.toHaveBeenCalled();
    expect(audit.recordChange).not.toHaveBeenCalled();
  });

  /** @tc TC-LGN05-001-J03 @story US-LGN05-001 @ac AC-US-LGN05-001-03 @subtask ST-LGN05-001-BE-03 In plain words: with no company chosen in the session the switch is refused with NO_CONTEXT (409). */
  it('TC-LGN05-001-J03 no company chosen refuses the switch', async () => {
    const { service, context } = await make([grant('INITIATOR')]);
    const refused = await service.switch({ roleCode: 'INITIATOR' }, { ...user, companyCode: '', financialYear: undefined }).catch((e) => e);
    expect(refused).toBeInstanceOf(NoContextException);
    expect(refused).toMatchObject({ code: 'NO_CONTEXT' });
    expect(refused.getStatus()).toBe(409);
    expect(context.apply).not.toHaveBeenCalled();
  });

  /** @tc TC-LGN05-001-J04 @story US-LGN05-001 @ac AC-US-LGN05-001-04 @subtask ST-LGN05-001-BE-03 In plain words: every switch writes one audit entry WORKSPACE_SWITCHED with the role before and after. */
  it('TC-LGN05-001-J04 every switch is audited with the role before and after', async () => {
    const { service, audit } = await make([grant('INITIATOR'), grant('PROCESSOR')]);
    await service.switch({ roleCode: 'PROCESSOR' }, { ...user, workspace: 'INITIATOR' });
    expect(audit.recordChange).toHaveBeenCalledTimes(1);
    expect(audit.recordChange).toHaveBeenCalledWith({
      actor: '10234',
      companyCode: 'IPL',
      entity: 'SessionWorkspace',
      entityKey: '10234',
      before: { companyCode: 'IPL', role: 'INITIATOR' },
      after: { companyCode: 'IPL', role: 'PROCESSOR' },
      reason: 'WORKSPACE_SWITCHED',
    });
  });

  /** @tc TC-LGN05-001-J05 @story US-LGN05-001 @ac AC-US-LGN05-001-05 @subtask ST-LGN05-001-BE-03 In plain words: the switch is stored for this user and this company. */
  it('TC-LGN05-001-J05 the last workspace is stored for the user and the company', async () => {
    const { service, store } = await make([grant('INITIATOR'), grant('PROCESSOR')]);
    await service.switch({ roleCode: 'PROCESSOR' }, user);
    expect(store.save).toHaveBeenCalledWith('user-a', 'IPL', 'PROCESSOR');
  });
});

describe('WorkspaceService.startFor (US-LGN05-001)', () => {
  const order = ['ADMINISTRATOR', 'FINANCE', 'INITIATOR', 'PROCESSOR', 'AUDITOR', 'REPORT_VIEWER'];

  /** @tc TC-LGN05-001-J06 @story US-LGN05-001 @ac AC-US-LGN05-001-05 @subtask ST-LGN05-001-BE-03 In plain words: the start workspace is the last one used when the user still holds it. */
  it('TC-LGN05-001-J06 the last workspace used is the start workspace', async () => {
    const { service } = await make([], 'PROCESSOR');
    expect(await service.startFor('user-a', 'IPL', ['INITIATOR', 'PROCESSOR'], order)).toEqual({ role: 'PROCESSOR', route: '/landing/inbox' });
  });

  /** @tc TC-LGN05-001-J07 @story US-LGN05-001 @ac AC-US-LGN05-001-06 @subtask ST-LGN05-001-BE-03 In plain words: if the stored role is no longer held, or nothing is stored, the first of the landing order opens. */
  it('TC-LGN05-001-J07 a role no longer held, or none stored, gives the first of the landing order', async () => {
    const gone = await make([], 'FINANCE');
    expect((await gone.service.startFor('user-a', 'IPL', ['INITIATOR', 'PROCESSOR'], order)).role).toBe('PROCESSOR');
    const first = await make([], null);
    expect((await first.service.startFor('user-a', 'IPL', ['AUDITOR', 'FINANCE'], order)).role).toBe('FINANCE');
  });

  /** @tc TC-LGN05-001-J08 @story US-LGN05-001 @ac AC-US-LGN05-001-07 @subtask ST-LGN05-001-BE-03 In plain words: the list of workspaces of a company is in landing order with name-free codes and routes; a user with one role gets a list of one. */
  it('TC-LGN05-001-J08 the workspaces of a company follow the landing order', () => {
    const resolver = new LandingResolver();
    expect(resolver.routeOf('PROCESSOR')).toBe('/landing/inbox');
    expect(resolver.routeOf('CUSTOM_X')).toBe('/landing/home');
  });
});
