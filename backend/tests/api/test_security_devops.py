"""
@file           test_security_devops.py
@module         Security tests
@description    Security tests of story US-SEC01-009, hosting and pipeline controls. In plain words: the checks that can run today run (secrets scan with Gitleaks, production settings, dependency audit, locked versions, the alarm settings); the checks that need the UAT and Production hosting, or the pipeline and repository settings, are written as named skips that say what they wait for (TBD-SEC01-04).
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-29

@epic           EPIC-SEC-01
@story          US-SEC01-009
@subtask        ST-SEC01-009-IN-01
@lld            LLD-EPIC-SEC-01 v0.4 6
@lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.4.md
@status         built
"""

import json
import os
import re
import shutil
import subprocess
from pathlib import Path

import pytest
import requests
from conftest import AUTH, TEST_PASSWORD

BACKEND = Path(__file__).resolve().parents[2]
SOURCE = BACKEND.parent
PROJECT = SOURCE.parent
FRONTEND = SOURCE / "frontend"
WAITS_FOR_HOSTING = "TBD-SEC01-04: the UAT and Production hosting (AWS, Jenkins) does not exist yet; the check is written and runs when it does"


def test_tc_sec01_009_s01():
    """@tc TC-SEC01-009-S01
    @story US-SEC01-009
    @ac AC-SEC-PLT-06
    @subtask ST-SEC01-009-IN-01
    In plain words: HTTPS at the entry and TLS to the database and the cache, per environment.
    """
    pytest.skip(WAITS_FOR_HOSTING)


def test_tc_sec01_009_s02():
    """@tc TC-SEC01-009-S02
    @story US-SEC01-009
    @ac AC-SEC-PLT-07
    @subtask ST-SEC01-009-IN-02
    In plain words: encryption at rest for the database, the storage, the backups and the cache; keys in the key service.
    """
    pytest.skip(WAITS_FOR_HOSTING)


def test_tc_sec01_009_s03():
    """@tc TC-SEC01-009-S03
    @story US-SEC01-009
    @ac AC-SEC-PLT-09
    @subtask ST-SEC01-009-IN-03
    In plain words: Gitleaks finds no secret in the committed code and its history (run through its Docker image; it needs Docker). Installed packages and build output are not committed, so they are not scanned here.
    """
    if not shutil.which("docker"):
        pytest.skip("Docker is not available, so Gitleaks cannot run here")
    cmd = ["docker", "run", "--rm", "-v", f"{SOURCE}:/repo", "zricethezav/gitleaks:latest", "detect", "--source", "/repo", "--no-banner", "--redact"]
    run = subprocess.run(cmd, capture_output=True, text=True, timeout=600, env={**os.environ, "MSYS_NO_PATHCONV": "1"})
    assert run.returncode == 0, f"Gitleaks found something:\n{run.stdout[-1500:]}\n{run.stderr[-500:]}"


def test_tc_sec01_009_s04(local_user):
    """@tc TC-SEC01-009-S04
    @story US-SEC01-009
    @ac AC-SEC-PLT-22
    @subtask ST-SEC01-009-IN-04
    In plain words: the boot check starts both APIs in dev, test, UAT and production and passes (in production there is no development route and no API-documentation route); the seeded administrator has no password, so it cannot sign in with one.
    """
    run = subprocess.run(["node", "scripts/boot-check.js"], cwd=BACKEND, capture_output=True, text=True, timeout=600)
    assert run.returncode == 0 and "Boot check: PASS" in run.stdout, run.stdout[-1500:] + run.stderr[-500:]
    res = requests.post(f"{AUTH}/sign-in", json={"employeeCode": "10001", "password": TEST_PASSWORD}, timeout=15)
    assert res.status_code == 401, "the seeded administrator must not sign in with a known password"


def audit_high(path: Path) -> list[str]:
    """High or critical findings of `npm audit` that have a fix which is not a major version change."""
    run = subprocess.run("npm audit --json", cwd=path, shell=True, capture_output=True, text=True, timeout=300)
    data = json.loads(run.stdout or "{}")
    found = []
    for name, v in (data.get("vulnerabilities") or {}).items():
        fix = v.get("fixAvailable")
        fixable = fix is True or (isinstance(fix, dict) and not fix.get("isSemVerMajor", True))
        if v.get("severity") in ("high", "critical") and fixable:
            found.append(f"{path.name}: {name} ({v['severity']}) can be fixed without a major change")
    return found


def test_tc_sec01_009_s05():
    """@tc TC-SEC01-009-S05
    @story US-SEC01-009
    @ac AC-SEC-PLT-25
    @subtask ST-SEC01-009-IN-05
    In plain words: `npm audit` reports no high or critical finding that has a fix without a major version change, in the back end and the front end. (Findings that need a major change are listed in the release summary and decided by Saurabh.)
    """
    found = audit_high(BACKEND) + audit_high(FRONTEND)
    assert found == [], "\n".join(found)


def test_tc_sec01_009_s06():
    """@tc TC-SEC01-009-S06
    @story US-SEC01-009
    @ac AC-SEC-PLT-26
    @subtask ST-SEC01-009-IN-06
    In plain words: both parts have a lock file; no dependency is declared as latest or with a star; the written schedule for dependency updates exists.
    """
    for part in (BACKEND, FRONTEND):
        assert (part / "package-lock.json").is_file(), f"no lock file in {part.name}"
        package = json.loads((part / "package.json").read_text(encoding="utf-8"))
        loose = [n for section in ("dependencies", "devDependencies") for n, v in (package.get(section) or {}).items() if v in ("latest", "*", "")]
        assert loose == [], f"{part.name}: loose versions {loose}"
    assert (PROJECT / "docs" / "standards" / "DEPENDENCY-UPDATE-SCHEDULE-v0.1.md").is_file()


def test_tc_sec01_009_s07():
    """@tc TC-SEC01-009-S07
    @story US-SEC01-009
    @ac AC-SEC-PLT-32
    @subtask ST-SEC01-009-IN-07
    In plain words: images are built only by the pipeline (the review rule of the main branch is read from the repository host by the check of TC-SEC01-017-S04).
    """
    jenkinsfile = SOURCE / "Jenkinsfile"
    assert jenkinsfile.is_file(), "no Jenkinsfile at the root of the source repository (decision B-06)"
    text = jenkinsfile.read_text(encoding="utf-8")
    assert text.count("docker build") == 1 and "stage('imageBuild')" in text, "images are built only in the imageBuild stage of the pipeline"
    # the review rule of the main branch is read from the repository host by TestProtectedBuild (TC-SEC01-017-S04) in the stage repositoryRules


def test_tc_sec01_009_s08():
    """@tc TC-SEC01-009-S08
    @story US-SEC01-009
    @ac AC-SEC-PLT-38
    @subtask ST-SEC01-009-IN-08
    In plain words: the alarm on repeated refusals has a threshold, a window and a named owner (the numbers are settings, B-08).
    """
    text = (BACKEND / "libs" / "settings" / "src" / "settings.defaults.ts").read_text(encoding="utf-8")
    values = dict(re.findall(r"'(alarm\.[A-Za-z.]+)': '([^']*)'", text))
    assert int(values["alarm.refusals.threshold"]) > 0 and int(values["alarm.refusals.windowMinutes"]) > 0
    owner = os.environ.get("SETTING_ALARM_OWNER") or values["alarm.owner"]
    if "to be named" in owner:
        pytest.xfail("the alarm owner is not named yet (open point M9: Saurabh names the owner)")
    assert owner.strip()
