"""
@file          test_incident_plan.py
@module        Security tests, process

@description
Incident plan test. In plain words: the plan exists, names an owner and records one walk-through.

@author        Deepmindz AMS team
@version       0.1.0
@since         2026-11-29

@story         US-SEC01-017
@subtask       ST-SEC01-017-IN-06, ST-SEC01-017-IN-07
@lld           LLD-EPIC-SEC-01 v0.10 §6.20
@lld-file      docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
@pseudo-source docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/tests/process/test_incident_plan.py
@lld-synced    v0.10
@status        built
"""

import re
from pathlib import Path

import pytest

PLAN = Path(__file__).resolve().parents[4] / "docs" / "modules" / "SEC" / "INCIDENT-PLAN-v0.1.md"
SECTIONS = ["Owner", "Steps", "Contacts", "Evidence to keep", "Walk-throughs"]


class TestIncidentPlan:
    """TestIncidentPlan.

    In plain words: SC-A09-05: the incident plan is written and has been walked through.

    @rtm
      epics: EPIC-SEC-01
      stories: US-SEC01-017
      workflows: none (platform)
    @owasp A09 AC-SEC-PLT-56  (SC-A09-05)
    """

    def test_plan_has_owner_and_walkthrough(self):
        """@tc TC-SEC01-017-S06 @story US-SEC01-017 @ac AC-US-SEC01-017-06 @subtask ST-SEC01-017-IN-06
        @owasp A09 AC-SEC-PLT-56  (SC-A09-05)
        In plain words: the plan file holds the five sections (owner, steps, contacts, evidence to keep, walk-throughs) and at least one walk-through row.
        """
        if not PLAN.parent.exists():
            pytest.skip("named skip: the documents project is not next to this repository, so the plan file cannot be read here")
        assert PLAN.exists(), "docs/modules/SEC/INCIDENT-PLAN-v0.1.md does not exist"
        text = PLAN.read_text(encoding="utf-8")
        headings = re.findall(r"^##\s+(?:\d+\.\s+)?(.+?)\s*$", text, flags=re.M)
        for section in SECTIONS:
            assert section in headings, f"the plan has no section '{section}'"
        walk = text.split("## 5. Walk-throughs")[-1] if "## 5. Walk-throughs" in text else text.split("Walk-throughs")[-1]
        rows = [ln for ln in walk.splitlines() if ln.startswith("|") and not re.match(r"^\|[\s:|-]+\|$", ln) and "Date" not in ln]
        assert rows, "the plan records no walk-through"
