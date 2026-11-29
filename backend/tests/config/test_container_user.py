"""
@file          test_container_user.py
@module        Security tests, configuration

@description
Container user test. In plain words: the back-end image does not run as the administrator user.

@author        Deepmindz AMS team
@version       0.1.0
@since         2026-11-29

@story         US-SEC01-017
@subtask       ST-SEC01-017-IN-01, ST-SEC01-017-IN-07
@lld           LLD-EPIC-SEC-01 v0.10 §6.20
@lld-file      docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
@pseudo-source docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/tests/config/test_container_user.py
@lld-synced    v0.10
@status        built
"""

import re
from pathlib import Path

import pytest

DOCKERFILE = Path(__file__).resolve().parents[2] / "dockerfile"
ADMIN_NAMES = {"root", "0", "administrator", "admin"}


def _final_stage(text: str) -> str:
    """The text after the last FROM line (the image that is run)."""
    return re.split(r"(?im)^FROM\s", text)[-1]


class TestContainerUser:
    """TestContainerUser.

    In plain words: SC-A05-06: the image has a limited user and the task roles have no wildcard permission.

    @rtm
      epics: EPIC-SEC-01
      stories: US-SEC01-017
      workflows: none (platform)
    @owasp A05 AC-SEC-PLT-47  (SC-A05-06)
    """

    def test_image_user_and_task_roles(self):
        """@tc TC-SEC01-017-S01 @story US-SEC01-017 @ac AC-US-SEC01-017-01 @subtask ST-SEC01-017-IN-01
        @owasp A05 AC-SEC-PLT-47  (SC-A05-06)
        In plain words: the `dockerfile` sets a non-administrator user before the start command.
        """
        stage = _final_stage(DOCKERFILE.read_text(encoding="utf-8"))
        lines = [ln.strip() for ln in stage.splitlines() if ln.strip() and not ln.strip().startswith("#")]
        users = [(i, ln.split(None, 1)[1].split(":")[0].strip()) for i, ln in enumerate(lines) if re.match(r"(?i)USER\s+\S", ln)]
        assert users, "the final stage has no USER line: the container runs as the administrator user (finding F-18)"
        index, name = users[-1]
        assert name.lower() not in ADMIN_NAMES, f"the last USER line names an administrator user: {name}"
        starts = [i for i, ln in enumerate(lines) if re.match(r"(?i)(CMD|ENTRYPOINT)\b", ln)]
        assert all(index < s for s in starts), "USER must come before the start command"

    def test_task_roles_have_no_wildcard(self):
        """@tc TC-SEC01-017-S01 @story US-SEC01-017 @ac AC-US-SEC01-017-01 @subtask ST-SEC01-017-IN-01
        @owasp A05 AC-SEC-PLT-47  (SC-A05-06)
        In plain words: the ECS task roles hold no wildcard permission (named skip: the AWS settings are not in this repository).
        """
        pytest.skip("named skip: the AWS task-role policies are DevOps settings outside this repository (TBD-SEC01-04, owner: Deepmindz DevOps with IPL IT); the check runs when they are readable")
