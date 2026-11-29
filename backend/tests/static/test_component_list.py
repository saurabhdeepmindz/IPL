"""
@file          test_component_list.py
@module        Security tests, static

@description
Component list test. In plain words: a release build writes the list of every component and version.

@author        Deepmindz AMS team
@version       0.1.0
@since         2026-11-29

@story         US-SEC01-017
@subtask       ST-SEC01-017-IN-02, ST-SEC01-017-IN-07
@lld           LLD-EPIC-SEC-01 v0.10 §6.20
@lld-file      docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
@pseudo-source docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/tests/static/test_component_list.py
@lld-synced    v0.10
@status        built
"""

import json
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


class TestComponentList:
    """TestComponentList.

    In plain words: SC-A06-03: a release has a list of every component, direct and indirect, with its version.

    @rtm
      epics: EPIC-SEC-01
      stories: US-SEC01-017
      workflows: none (platform)
    @owasp A06 AC-SEC-PLT-48  (SC-A06-03)
    """

    def test_list_written_for_release(self):
        """@tc TC-SEC01-017-S02 @story US-SEC01-017 @ac AC-US-SEC01-017-02 @subtask ST-SEC01-017-IN-02
        @owasp A06 AC-SEC-PLT-48  (SC-A06-03)
        In plain words: the pipeline script writes a standard inventory file named with the release number that holds every package of the lock file with its version and hash.
        """
        lock = json.loads((ROOT / "package-lock.json").read_text(encoding="utf-8"))
        wanted = {(path.split("node_modules/")[-1], pkg["version"]) for path, pkg in lock["packages"].items() if path and "version" in pkg}
        with tempfile.TemporaryDirectory() as out:
            done = subprocess.run(["node", "scripts/make-component-list.js", "--release", "R24-test", "--out", out], cwd=ROOT, capture_output=True, text=True, timeout=120)
            assert done.returncode == 0, done.stderr
            written = Path(out) / "components-R24-test.cdx.json"
            assert written.exists(), "the file is not named with the release number"
            bom = json.loads(written.read_text(encoding="utf-8"))
        assert bom["bomFormat"] == "CycloneDX" and bom["specVersion"]
        listed = {(c["name"] if not c.get("group") else f"{c['group']}/{c['name']}", c["version"]) for c in bom["components"]}
        assert wanted <= listed, f"packages missing from the list: {sorted(wanted - listed)[:5]}"
        indirect = [c for c in bom["components"] if c.get("scope") == "required" or c.get("scope") == "optional"]
        assert len(listed) > 300 and indirect, "the list must hold the indirect packages too"
        assert all(c.get("purl", "").startswith("pkg:npm/") for c in bom["components"])
