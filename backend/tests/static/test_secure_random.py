"""
@file          test_secure_random.py
@module        Security tests, static

@description
Secure random tests. In plain words: security code takes random values only from the secure source.

@author        Deepmindz AMS team
@version       0.1.0
@since         2026-11-29

@story         US-SEC01-014
@subtask       ST-SEC01-014-BE-02, ST-SEC01-014-BE-06
@lld           LLD-EPIC-SEC-01 v0.10 §6.17
@lld-file      docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
@pseudo-source docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/tests/static/test_secure_random.py
@lld-synced    v0.10
@status        built
"""

import json
import shutil
import subprocess
import tempfile
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
RULE = ROOT / "tools" / "semgrep" / "secure-random.yml"
TARGETS = ["libs/core/src/auth", "libs/security"]


def _semgrep(*targets: str) -> list[dict]:
    """Findings of the rule on the targets (paths relative to the back-end folder)."""
    cmd = ["semgrep", "scan", "--config", str(RULE), "--json", "--quiet", "--disable-version-check", *targets]
    return json.loads(subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, timeout=300).stdout)["results"]


class TestSecureRandom:
    """TestSecureRandom.

    In plain words: SC-A02-07: tokens come from the secure random source and are long enough.

    @rtm
      epics: EPIC-SEC-01
      stories: US-SEC01-014
      workflows: none (platform)
    @owasp A02 AC-SEC-PLT-42  (SC-A02-07)
    """

    def test_no_weak_random_in_security_code(self):
        """@tc TC-SEC01-014-S02 @story US-SEC01-014 @ac AC-US-SEC01-014-02 @subtask ST-SEC01-014-BE-02
        @owasp A02 AC-SEC-PLT-42  (SC-A02-07)
        In plain words: the rule finds no weak random call in the security code, and does find one in a sample that has it.
        """
        if shutil.which("semgrep") is None:
            pytest.skip("named skip: Semgrep is not installed here (B25, Application Control policy); it runs in the temporary environment and the pipeline")
        assert _semgrep(*TARGETS) == [], "a weak random call is in the security code"
        with tempfile.TemporaryDirectory() as tmp:
            sample = Path(tmp) / "sample.ts"
            sample.write_text("export const token = Math.random().toString(36);" + chr(10), encoding="utf-8")
            assert len(_semgrep(str(sample))) == 1, "the rule does not find Math.random in a sample: the rule is wrong"
