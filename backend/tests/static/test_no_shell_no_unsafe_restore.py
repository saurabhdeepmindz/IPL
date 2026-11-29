"""
@file          test_no_shell_no_unsafe_restore.py
@module        Security tests, static

@description
Static tests. In plain words: no operating-system command from input and no object restored from input.

@author        Deepmindz AMS team
@version       0.1.0
@since         2026-11-29

@story         US-SEC01-015
@subtask       ST-SEC01-015-BE-04, ST-SEC01-015-BE-06
@lld           LLD-EPIC-SEC-01 v0.10 §6.18
@lld-file      docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
@pseudo-source docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/tests/static/test_no_shell_no_unsafe_restore.py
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
RULES = ROOT / "tools" / "semgrep"
TARGETS = ["libs", "apps"]
SAMPLES = {
    "no-shell.yml": "import { execSync } from 'child_process';" + chr(10) + "export const run = (c: string) => execSync(c);" + chr(10),
    "no-unsafe-restore.yml": "export const run = (s: string) => eval(s);" + chr(10),
}


def _semgrep(rule: str, *targets: str) -> list[dict]:
    """Findings of one rule on the targets (paths relative to the back-end folder)."""
    cmd = ["semgrep", "scan", "--config", str(RULES / rule), "--json", "--quiet", "--disable-version-check", *targets]
    return json.loads(subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, timeout=600).stdout)["results"]


def _needs_semgrep() -> None:
    if shutil.which("semgrep") is None:
        pytest.skip("named skip: Semgrep is not installed here (B25, Application Control policy); it runs in the temporary environment and the pipeline")


def _rule_works(rule: str) -> bool:
    """The rule finds a sample that has the fault: a rule that finds nothing anywhere proves nothing."""
    with tempfile.TemporaryDirectory() as tmp:
        sample = Path(tmp) / "sample.ts"
        sample.write_text(SAMPLES[rule], encoding="utf-8")
        return len(_semgrep(rule, str(sample))) >= 1


class TestNoShellNoUnsafeRestore:
    """TestNoShellNoUnsafeRestore.

    In plain words: SC-A03-07 and SC-A08-06: the static rules find nothing in application code.

    @rtm
      epics: EPIC-SEC-01
      stories: US-SEC01-015
      workflows: none (platform)
    @owasp A03 AC-SEC-PLT-44  (SC-A03-07)
    @owasp A08 AC-SEC-PLT-54  (SC-A08-06)
    """

    def test_no_os_command_from_input(self):
        """@tc TC-SEC01-015-S02 @story US-SEC01-015 @ac AC-US-SEC01-015-02 @subtask ST-SEC01-015-BE-04
        @owasp A03 AC-SEC-PLT-44  (SC-A03-07)
        In plain words: Semgrep finds no shell or command started from input in `libs` and `apps` (spec files excluded).
        """
        _needs_semgrep()
        assert _rule_works("no-shell.yml"), "the rule does not find a command in a sample: the rule is wrong"
        assert _semgrep("no-shell.yml", *TARGETS) == [], "an operating-system command is in application code"

    def test_no_unsafe_restore(self):
        """@tc TC-SEC01-015-S03 @story US-SEC01-015 @ac AC-US-SEC01-015-03 @subtask ST-SEC01-015-BE-04
        @owasp A08 AC-SEC-PLT-54  (SC-A08-06)
        In plain words: Semgrep finds no eval, dynamic function or object-restoring call in `libs` and `apps`.
        """
        _needs_semgrep()
        assert _rule_works("no-unsafe-restore.yml"), "the rule does not find eval in a sample: the rule is wrong"
        assert _semgrep("no-unsafe-restore.yml", *TARGETS) == [], "an unsafe restore or eval is in application code"
