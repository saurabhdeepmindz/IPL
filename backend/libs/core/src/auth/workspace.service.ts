/**
 * @file    workspace.service.ts
 * @module  AuthCoreModule
 *
 * @description
 * Workspace service. In plain words: switches the active workspace (role) of a session (API-ME-03), remembers the last workspace of a user in a company, and chooses the workspace AMS starts in.
 *
 * @author  Deepmindz AMS team
 * @version 0.1.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-05
 * @story          US-LGN05-001
 * @subtask        ST-LGN05-001-BE-02
 * @contract       API-ME-03
 * @lld            LLD-EPIC-LGN-05 v0.1 §3
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-05/LLD-EPIC-LGN-05-Workspace-switcher-v0.1.md
 * @status         built
 */

import { Injectable } from '@nestjs/common';
import { AuditService } from '@libs/audit';
import { startOfIndianDay } from '@libs/common';
import { UserCompanyRoleRepository, UserWorkspaceRepository } from '@libs/organisation';
import { SessionUser } from '../authorization/session-user.interface';
import { NoContextException, SessionEndedException, WorkspaceNotAllowedException } from './errors';
import { LandingResolver } from './landing.resolver';
import { LandingChoice, WorkspaceItem, WorkspaceResult } from './me-profile.types';
import { SessionContextService } from './session-context.service';

/**
 * WorkspaceService.
 *
 * In plain words: the workspace rules
 *
 * @rtm
 *   epics:     EPIC-LGN-05
 *   stories:   US-LGN05-001
 *   workflows: UF-03
 *   frd:       FR-040.4
 *   contracts: API-ME-03
 *   ac:        AC-US-LGN05-001-01, AC-US-LGN05-001-02, AC-US-LGN05-001-03, AC-US-LGN05-001-04, AC-US-LGN05-001-05, AC-US-LGN05-001-06, AC-US-LGN05-001-07
 *   lld:       LLD-EPIC-LGN-05 v0.1 section 3
 */
@Injectable()
export class WorkspaceService {
  constructor(
    private readonly roles: UserCompanyRoleRepository,
    private readonly store: UserWorkspaceRepository,
    private readonly context: SessionContextService,
    private readonly landing: LandingResolver,
    private readonly audit: AuditService,
  ) {}

  /**
   * switch.
   *
   * In plain words: checks that the role is an Active role of the user in the company of the session, stores it in the session, remembers it as the last workspace, writes the audit entry and returns the page of the role with a new access token.
   *
   * @epic      EPIC-LGN-05
   * @story     US-LGN05-001
   * @subtask   ST-LGN05-001-BE-02
   * @frd       FR-040.4
   * @workflow  UF-03
   * @contract  API-ME-03
   * @ac        AC-US-LGN05-001-01, AC-US-LGN05-001-02, AC-US-LGN05-001-03, AC-US-LGN05-001-04, AC-US-LGN05-001-05
   * @lld       LLD-EPIC-LGN-05 v0.1 §3
   * @status    built
   *
   * @dependencies UserCompanyRoleRepository.listByUser, SessionContextService.apply, UserWorkspaceRepository.save, AuditService.recordChange
   *
   * @param dto The role code to work as
   * @param user The signed-in user (with the company, the year and the session id)
   * @returns The workspace, its page and the new access token
   * @throws NoContextException No company is chosen in the session (409)
   * @throws WorkspaceNotAllowedException The role is not an Active role of the user in the company (403)
   * @throws SessionEndedException The token carries no session
   */
  async switch(dto: { roleCode: string }, user: SessionUser): Promise<WorkspaceResult> {
    if (!user.companyCode || !user.financialYear) throw new NoContextException();
    const held = (await this.roles.listByUser(user.userId, user.companyCode, startOfIndianDay())).filter((g) => g.roleStatus === 'ACTIVE');
    if (!held.some((g) => g.roleCode === dto.roleCode)) throw new WorkspaceNotAllowedException();
    if (!user.sessionId) throw new SessionEndedException();
    const token = await this.context.apply(user.sessionId, user, user.companyCode, user.financialYear, dto.roleCode);
    await this.store.save(user.userId, user.companyCode, dto.roleCode);
    await this.audit.recordChange({
      actor: user.employeeCode,
      companyCode: user.companyCode,
      entity: 'SessionWorkspace',
      entityKey: user.employeeCode,
      before: user.workspace ? { companyCode: user.companyCode, role: user.workspace } : null,
      after: { companyCode: user.companyCode, role: dto.roleCode },
      reason: 'WORKSPACE_SWITCHED',
    });
    return { workspace: { role: dto.roleCode, route: this.landing.routeOf(dto.roleCode) }, accessToken: token.accessToken, expiresIn: token.expiresIn };
  }

  /**
   * startFor.
   *
   * In plain words: the workspace AMS opens when the user chooses a company: the last one used when the user still holds it, otherwise the first of the landing order.
   *
   * @epic      EPIC-LGN-05
   * @story     US-LGN05-001
   * @subtask   ST-LGN05-001-BE-02
   * @contract  API-ME-02
   * @ac        AC-US-LGN05-001-05, AC-US-LGN05-001-06
   * @lld       LLD-EPIC-LGN-05 v0.1 §3
   * @status    built
   *
   * @dependencies UserWorkspaceRepository.findLast, LandingResolver.resolve
   *
   * @param userId The user
   * @param companyCode The company chosen
   * @param roleCodes The Active role codes the user holds in the company
   * @param order The role codes in landing order (the setting `landing.order`)
   * @returns The role and the route of the page it opens
   */
  async startFor(userId: string, companyCode: string, roleCodes: string[], order: string[]): Promise<LandingChoice> {
    const last = await this.store.findLast(userId, companyCode);
    if (last && roleCodes.includes(last)) return { role: last, route: this.landing.routeOf(last) };
    return this.landing.resolve(roleCodes, order);
  }

  /**
   * itemsFor.
   *
   * In plain words: the workspaces of a company in landing order (roles that are not in the order follow, in the order given), each with its page.
   *
   * @epic      EPIC-LGN-05
   * @story     US-LGN05-001
   * @subtask   ST-LGN05-001-BE-02
   * @contract  API-ME-01
   * @ac        AC-US-LGN05-001-07
   * @lld       LLD-EPIC-LGN-05 v0.1 §3
   * @status    built
   *
   * @dependencies LandingResolver.routeOf
   *
   * @param active The Active roles of the user in the company
   * @param order The role codes in landing order
   * @returns The workspaces
   */
  itemsFor(active: { roleCode: string; roleName: string }[], order: string[]): WorkspaceItem[] {
    const rank = (code: string): number => {
      const at = order.indexOf(code);
      return at === -1 ? order.length : at;
    };
    return [...active].sort((a, b) => rank(a.roleCode) - rank(b.roleCode)).map((r) => ({ code: r.roleCode, name: r.roleName, route: this.landing.routeOf(r.roleCode) }));
  }

  /**
   * lastFor.
   *
   * In plain words: the last workspace used in the company when the user still holds it, otherwise null.
   *
   * @epic      EPIC-LGN-05
   * @story     US-LGN05-001
   * @subtask   ST-LGN05-001-BE-02
   * @contract  API-ME-01
   * @ac        AC-US-LGN05-001-07
   * @lld       LLD-EPIC-LGN-05 v0.1 §3
   * @status    built
   *
   * @dependencies UserWorkspaceRepository.findLast
   *
   * @param userId The user
   * @param companyCode The company
   * @param roleCodes The Active role codes the user holds there
   * @returns The role code or null
   */
  async lastFor(userId: string, companyCode: string, roleCodes: string[]): Promise<string | null> {
    const last = await this.store.findLast(userId, companyCode);
    return last && roleCodes.includes(last) ? last : null;
  }
}
