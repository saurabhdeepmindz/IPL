/**
 * @file    WorkspaceSwitcher.tsx
 * @module  Layout
 *
 * @description
 * The workspace (role) switch in the header. In plain words: shows the workspace of the session. A user with several roles in the company opens the list and chooses another one without signing out (API-ME-03); a user with one role sees a fixed label.
 *
 * @author  Deepmindz AMS team
 * @version 1.0.0
 * @since   2026-11-29
 *
 * @epic           EPIC-LGN-05
 * @story          US-LGN05-002
 * @subtask        ST-LGN05-002-FE-01
 * @lld            LLD-EPIC-LGN-05 v0.1 §6a
 * @lld-file       docs/modules/LGN/lld/EPIC-LGN-05/LLD-EPIC-LGN-05-Workspace-switcher-v0.1.md
 * @pseudo-source  docs/modules/LGN/lld/EPIC-LGN-05/pseudo-code/src/components/layout/WorkspaceSwitcher.tsx
 * @lld-synced     v0.1
 * @status         built
 */
'use client';

import { useState } from 'react';
import { useMe } from '../../hooks/useMe';
import { useSelectWorkspace } from '../../hooks/useSelectWorkspace';
import { hf } from '@/hf/hf';
import { HfIcon } from '@/hf/HfIcon';
import { roleLabel } from '@/lib/utils';
import { useSessionStore } from '@/store/session.store';

/**
 * WorkspaceSwitcher.
 *
 * In plain words: the "Workspace" box of the top bar. The list holds the Active roles of the user in the company, in landing order. Choosing one saves it and opens the Opening page, which opens the page of that workspace. A refused switch changes nothing and says so.
 *
 * @epic      EPIC-LGN-05
 * @story     US-LGN05-002
 * @subtask   ST-LGN05-002-FE-01
 * @workflow  UF-03
 * @screen    LGN-11
 * @contract  API-ME-01, API-ME-03
 * @ac        AC-US-LGN05-002-01, AC-US-LGN05-002-02, AC-US-LGN05-002-03
 * @lld       LLD-EPIC-LGN-05 v0.1 §6a
 * @status    built
 *
 * @dependencies useSessionStore, useMe, useSelectWorkspace
 */
export function WorkspaceSwitcher() {
  const user = useSessionStore((s) => s.user);
  const [open, setOpen] = useState(false);
  const { data: profile } = useMe();
  const choose = useSelectWorkspace();
  const workspaces = profile?.companies.find((c) => c.code === user?.companyCode)?.workspaces ?? [];
  const active = user?.workspace ?? '';
  const label = workspaces.find((w) => w.code === active)?.name ?? (active ? roleLabel(active) : '-');
  const pick = (code: string) => {
    setOpen(false);
    if (code !== active) choose.mutate(code);
  };
  if (workspaces.length < 2) {
    return (
      <div className={hf('ctx-select ws-fixed')} data-testid="workspace-fixed">
        <small>Workspace</small>
        <b>
          <HfIcon name="key" size="sm" />
          <span>{label}</span>
        </b>
      </div>
    );
  }
  return (
    <div className={hf('menu-wrap')}>
      <button className={hf('ctx-select')} type="button" aria-haspopup="true" aria-expanded={open} data-testid="workspace-switcher" onClick={() => setOpen(!open)}>
        <small>Workspace</small>
        <b>
          <HfIcon name="key" size="sm" />
          <span>{label}</span>
          <HfIcon name="chevD" size="sm" />
        </b>
      </button>
      {open ? (
        <div className={hf('menu open')} role="menu" data-testid="workspace-menu">
          <div className={hf('mh')}>Your workspaces</div>
          {workspaces.map((w) => {
            const isCurrent = w.code === active;
            return (
              <button key={w.code} type="button" role="menuitem" className={isCurrent ? hf('sel') : undefined} aria-current={isCurrent ? 'true' : undefined} data-testid={`workspace-${w.code}`} onClick={() => pick(w.code)}>
                {isCurrent ? <HfIcon name="check" size="sm" /> : <span style={{ width: 16 }} />}
                {w.name}
              </button>
            );
          })}
        </div>
      ) : null}
      {choose.isError ? (
        <span role="alert" className={hf('help')}>
          Could not switch workspace. Your current workspace is unchanged. Try again.
        </span>
      ) : null}
    </div>
  );
}
