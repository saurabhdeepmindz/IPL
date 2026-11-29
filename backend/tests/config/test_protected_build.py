"""
@file          test_protected_build.py
@module        Security tests, configuration

@description
Protected build test. In plain words: the main line needs a reviewed pull request, and the pipeline is the only builder.

@author        Deepmindz AMS team
@version       0.1.0
@since         2026-11-30

@story         US-SEC01-017
@subtask       ST-SEC01-017-IN-04
@lld           LLD-EPIC-SEC-01 v0.10 §6.20
@lld-file      docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
@pseudo-source docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/tests/config/test_protected_build.py
@lld-synced    v0.10
@status        built
"""

import os
from pathlib import Path

import pytest

JENKINSFILE = Path(__file__).resolve().parents[3] / "Jenkinsfile"


class TestProtectedBuild:
    """TestProtectedBuild.

    In plain words: SC-A06-05: branch rules, release rights, isolated runners and secret storage.

    @rtm
      epics: EPIC-SEC-01
      stories: US-SEC01-017
      workflows: none (platform)
    @owasp A06 AC-SEC-PLT-50  (SC-A06-05)
    """

    def test_pipeline_runs_in_the_repository_checks(self):
        """@tc TC-SEC01-017-S04 @story US-SEC01-017 @ac AC-US-SEC01-017-04 @subtask ST-SEC01-017-IN-04
        @owasp A06 AC-SEC-PLT-50  (SC-A06-05)
        In plain words: the Jenkinsfile has the stage `repositoryRules` that runs this very check with a read-only token taken from the credential store.
        """
        text = JENKINSFILE.read_text(encoding="utf-8")
        stage = text[text.index("stage('repositoryRules')"):]
        assert "test_protected_build.py" in stage and "withCredentials" in stage and "GITHUB_TOKEN" in stage

    def test_branch_rules_on_the_repository_host(self):
        """@tc TC-SEC01-017-S04 @story US-SEC01-017 @ac AC-US-SEC01-017-04 @subtask ST-SEC01-017-IN-04
        @owasp A06 AC-SEC-PLT-50  (SC-A06-05)
        In plain words: the main line of the repository on the host is protected and a change needs at least one approving review. Needs a read-only token and the repository name in the environment (the pipeline stage gives both).
        """
        token, repo = os.environ.get("GITHUB_TOKEN"), os.environ.get("GITHUB_REPOSITORY")
        if not token or not repo:
            pytest.skip("named skip: the branch rules are read from the repository host with a read-only token (GITHUB_TOKEN and GITHUB_REPOSITORY); the pipeline stage repositoryRules provides them; owner of the token: Saurabh")
        import requests

        res = requests.get(f"https://api.github.com/repos/{repo}/branches/main/protection", headers={"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"}, timeout=30)
        assert res.status_code == 200, f"the main branch has no protection rule (HTTP {res.status_code})"
        reviews = res.json().get("required_pull_request_reviews") or {}
        assert reviews.get("required_approving_review_count", 0) >= 1, "a change to the main branch needs no approving review"
