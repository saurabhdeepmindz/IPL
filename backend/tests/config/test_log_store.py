"""
@file          test_log_store.py
@module        Security tests, configuration

@description
Log store test. In plain words: logs go to one protected store and are kept for the stated days.

@author        Deepmindz AMS team
@version       0.1.0
@since         2026-11-29

@story         US-SEC01-017
@subtask       ST-SEC01-017-IN-05, ST-SEC01-017-IN-07
@lld           LLD-EPIC-SEC-01 v0.10 §6.20
@lld-file      docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
@pseudo-source docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/tests/config/test_log_store.py
@lld-synced    v0.10
@status        built
"""

import re
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
DEFAULTS = ROOT / "libs" / "settings" / "src" / "settings.defaults.ts"


class TestLogStore:
    """TestLogStore.

    In plain words: SC-A09-04: logs go to one protected store and are kept for the stated days.

    @rtm
      epics: EPIC-SEC-01
      stories: US-SEC01-017
      workflows: none (platform)
    @owasp A09 AC-SEC-PLT-55  (SC-A09-04)
    """

    def test_retention_setting(self):
        """@tc TC-SEC01-017-S05 @story US-SEC01-017 @ac AC-US-SEC01-017-05 @subtask ST-SEC01-017-IN-05
        @owasp A09 AC-SEC-PLT-55  (SC-A09-04)
        In plain words: the setting `logs.retentionDays` exists with the accepted default of 365 days (decision L-19), the value the log groups are set up with.
        """
        found = re.search(r"'logs\.retentionDays':\s*'(\d+)'", DEFAULTS.read_text(encoding="utf-8"))
        assert found, "the setting logs.retentionDays does not exist"
        assert int(found.group(1)) == 365

    def test_central_store_and_write_only(self):
        """@tc TC-SEC01-017-S05 @story US-SEC01-017 @ac AC-US-SEC01-017-05 @subtask ST-SEC01-017-IN-05
        @owasp A09 AC-SEC-PLT-55  (SC-A09-04)
        In plain words: every service writes to the one central log store, the services cannot change old entries, and the retention of the store equals the setting.
        """
        pytest.skip("named skip: the CloudWatch log groups and their permissions are AWS settings outside this repository (TBD-SEC01-04, owner: Deepmindz DevOps with IPL IT); the check runs when they are readable")
