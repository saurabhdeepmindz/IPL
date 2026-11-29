"""
@file          test_image_builds.py
@module        Security tests, configuration

@description
Image build test. In plain words: the production image of the back end builds, starts as the limited user and can write to its storage folder.

@author        Deepmindz AMS team
@version       0.1.0
@since         2026-11-29

@story         US-SEC01-017
@subtask       ST-SEC01-017-IN-01
@lld           LLD-EPIC-SEC-01 v0.10 §6.20
@lld-file      docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
@pseudo-source docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/tests/config/test_image_builds.py
@lld-synced    v0.10
@status        built
"""

import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
TAG = "ipl-ams-api-image-test"


class TestImageBuilds:
    """TestImageBuilds.

    In plain words: DEF-SEC-003 and SC-A05-06: the image builds, runs as a limited user and can write to `storage`.

    @rtm
      epics: EPIC-SEC-01
      stories: US-SEC01-017
      workflows: none (platform)
    @owasp A05 AC-SEC-PLT-47  (SC-A05-06)
    """

    def test_image_builds_and_runs_as_limited_user(self):
        """@tc TC-SEC01-017-S01 @story US-SEC01-017 @ac AC-US-SEC01-017-01 @subtask ST-SEC01-017-IN-01
        @owasp A05 AC-SEC-PLT-47  (SC-A05-06)
        In plain words: `docker build` succeeds; a container made from the image reports a user number other than 0 and can create a file in `storage`.
        """
        if shutil.which("docker") is None or subprocess.run(["docker", "info"], capture_output=True, timeout=60).returncode != 0:
            pytest.skip("named skip: Docker is not running here; the check runs where Docker is available (the pipeline)")
        built = subprocess.run(["docker", "build", "-t", TAG, "."], cwd=ROOT, capture_output=True, text=True, timeout=1500)
        assert built.returncode == 0, "the image does not build (DEF-SEC-003): " + built.stderr[-800:]
        ran = subprocess.run(["docker", "run", "--rm", "--entrypoint", "sh", TAG, "-c", "id -u && touch storage/write-test && echo writable"], capture_output=True, text=True, timeout=120)
        assert ran.returncode == 0, ran.stderr[-500:]
        lines = ran.stdout.split()
        assert lines[0] != "0", "the container runs as the administrator user"
        assert lines[-1] == "writable"
