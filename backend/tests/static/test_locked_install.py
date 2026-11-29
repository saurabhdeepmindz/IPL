"""
@file          test_locked_install.py
@module        Security tests, static

@description
Locked install test. In plain words: installs use the lock file and the approved registry only.

@author        Deepmindz AMS team
@version       0.1.0
@since         2026-11-29

@story         US-SEC01-017
@subtask       ST-SEC01-017-IN-03, ST-SEC01-017-IN-07
@lld           LLD-EPIC-SEC-01 v0.9 §6.20
@lld-file      docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.9.md
@pseudo-source docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/tests/static/test_locked_install.py
@lld-synced    v0.9
@status        built
"""

import json
import re
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
REPO = ROOT.parent
APPROVED = "https://registry.npmjs.org/"
INSTALL = re.compile(r"\bnpm\s+(install|i)\b(?!\s+-g)")


def _pipeline_files() -> list[Path]:
    """The files that install packages: the dockerfile, a Jenkinsfile where it lives, and the workflow files of either repository folder."""
    found = [ROOT / "dockerfile"]
    for folder in (ROOT, REPO / "frontend"):
        found += list((folder / ".github" / "workflows").glob("*.y*ml")) if (folder / ".github" / "workflows").exists() else []
        found += [folder / "Jenkinsfile"] if (folder / "Jenkinsfile").exists() else []
    return found


class TestLockedInstall:
    """TestLockedInstall.

    In plain words: SC-A06-04: packages are installed from the lock file and the approved registry, and every lock entry has a hash.

    @rtm
      epics: EPIC-SEC-01
      stories: US-SEC01-017
      workflows: none (platform)
    @owasp A06 AC-SEC-PLT-49  (SC-A06-04)
    """

    def test_install_uses_lock_file(self):
        """@tc TC-SEC01-017-S03 @story US-SEC01-017 @ac AC-US-SEC01-017-03 @subtask ST-SEC01-017-IN-03
        @owasp A06 AC-SEC-PLT-49  (SC-A06-04)
        In plain words: the install steps use `npm ci` (never `npm install`), every package comes from the approved registry and every lock entry carries an integrity hash.
        """
        for path in _pipeline_files():
            text = path.read_text(encoding="utf-8")
            assert "npm ci" in text or "npm" not in text, f"{path.name} installs packages without npm ci"
            assert not INSTALL.search(text), f"{path.name} runs npm install: it ignores the lock file"
        packages = json.loads((ROOT / "package-lock.json").read_text(encoding="utf-8"))["packages"]
        entries = {p: v for p, v in packages.items() if p and v.get("resolved")}
        assert entries, "the lock file lists no resolved package"
        assert [p for p, v in entries.items() if not v["resolved"].startswith(APPROVED)] == [], "a package comes from another registry"
        assert [p for p, v in entries.items() if not v.get("integrity")] == [], "a lock entry has no integrity hash"
        npmrc = ROOT / ".npmrc"
        if npmrc.exists():
            assert "registry=" not in npmrc.read_text(encoding="utf-8").replace("registry=https://registry.npmjs.org/", ""), "the registry setting names another registry"

    def test_pipeline_stage_is_in_place(self):
        """@tc TC-SEC01-017-S03 @story US-SEC01-017 @ac AC-US-SEC01-017-03 @subtask ST-SEC01-017-IN-03
        @owasp A06 AC-SEC-PLT-49  (SC-A06-04)
        In plain words: the pipeline stage `lockedInstall` exists in the pipeline file (named skip until the place of that file is given, B-06).
        """
        jenkinsfiles = [p for p in (ROOT / "Jenkinsfile", REPO / "Jenkinsfile", REPO.parent / "Jenkinsfile") if p.exists()]
        if not jenkinsfiles:
            pytest.skip("named skip: no Jenkinsfile exists yet; its place is open (B-06, TBD-SEC01-04); the stage text is in the pseudo-code Jenkinsfile")
        assert "lockedInstall" in jenkinsfiles[0].read_text(encoding="utf-8")
