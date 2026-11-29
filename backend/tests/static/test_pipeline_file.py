"""
@file          test_pipeline_file.py
@module        Security tests, static

@description
Pipeline file test. In plain words: the Jenkinsfile at the root of the source repository has the stages of the baseline, runs on isolated runners and takes secrets only from the credential store.

@author        Deepmindz AMS team
@version       0.1.0
@since         2026-11-30

@story         US-SEC01-017
@subtask       ST-SEC01-017-IN-02, ST-SEC01-017-IN-03, ST-SEC01-017-IN-04
@lld           LLD-EPIC-SEC-01 v0.10 §6.20
@lld-file      docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
@pseudo-source docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/tests/static/test_pipeline_file.py
@lld-synced    v0.10
@status        built
"""

import re
from pathlib import Path

REPO = Path(__file__).resolve().parents[3]
JENKINSFILE = REPO / "Jenkinsfile"
STAGES = ["lockedInstall", "staticChecks", "unitTests", "build", "componentList", "dependencyAudit", "secretsScan", "staticAnalysis", "imageBuild", "repositoryRules"]
SECRET_LITERAL = re.compile(r"(?i)(password|passwd|secret|token|api[_-]?key)\s*[=:]\s*['\"][^'\"$]{6,}['\"]")


def _text() -> str:
    assert JENKINSFILE.is_file(), "there is no Jenkinsfile at the root of the source repository (decision B-06, 30 Nov 2026)"
    return JENKINSFILE.read_text(encoding="utf-8")


def _stage(text: str, name: str) -> str:
    """The text of one stage, from its stage('name') line to the next stage line."""
    start = text.index(f"stage('{name}')")
    nxt = re.search(r"\n    stage\('", text[start + 10:])
    return text[start:start + 10 + nxt.start()] if nxt else text[start:]


class TestPipelineFile:
    """TestPipelineFile.

    In plain words: SC-A06-03, SC-A06-04 and SC-A06-05 in the pipeline file.

    @rtm
      epics: EPIC-SEC-01
      stories: US-SEC01-017
      workflows: none (platform)
    @owasp A06 AC-SEC-PLT-50  (SC-A06-05)
    """

    def test_file_and_stages(self):
        """@tc TC-SEC01-017-S03 @story US-SEC01-017 @ac AC-US-SEC01-017-03 @subtask ST-SEC01-017-IN-03
        @owasp A06 AC-SEC-PLT-49  (SC-A06-04)
        In plain words: the file is a declarative pipeline whose braces match, each stage of the baseline is there once, the locked install comes first, and the install steps use `npm ci` only.
        """
        text = _text()
        assert text.lstrip().startswith("pipeline {") or "\npipeline {" in text, "not a declarative pipeline"
        assert text.count("{") == text.count("}"), "the braces do not match"
        for name in STAGES:
            assert text.count(f"stage('{name}')") == 1, f"stage {name} must be there once"
        assert text.index("stage('lockedInstall')") == min(text.index(f"stage('{n}')") for n in STAGES), "lockedInstall must be the first stage"
        install = _stage(text, "lockedInstall")
        assert "npm ci" in install and not re.search(r"npm\s+(install|i)\b", text), "installs must use npm ci"

    def test_component_list_and_audit_stages(self):
        """@tc TC-SEC01-017-S02 @story US-SEC01-017 @ac AC-US-SEC01-017-02 @subtask ST-SEC01-017-IN-02
        @owasp A06 AC-SEC-PLT-48  (SC-A06-03)
        In plain words: the component list stage runs the script with the release number and keeps the file with the build.
        """
        stage = _stage(_text(), "componentList")
        assert "scripts/make-component-list.js" in stage and "--release" in stage and "archiveArtifacts" in stage

    def test_runners_and_secrets(self):
        """@tc TC-SEC01-017-S04 @story US-SEC01-017 @ac AC-US-SEC01-017-04 @subtask ST-SEC01-017-IN-04
        @owasp A06 AC-SEC-PLT-50  (SC-A06-05)
        In plain words: no stage runs on any shared runner (`agent any` is refused), every stage names a container image or a labelled runner, and no secret is written in the file.
        """
        text = _text()
        assert "agent any" not in text, "a shared runner is refused"
        assert re.search(r"pipeline \{\s*agent none", text), "the pipeline must start with agent none, so each stage names its own runner"
        for name in STAGES:
            stage = _stage(text, name)
            assert re.search(r"agent \{\s*(docker|label)", stage), f"stage {name} has no container or labelled runner"
        assert SECRET_LITERAL.findall(text) == [], "a secret is written in the pipeline file"

    def test_images_are_built_only_by_the_pipeline(self):
        """@tc TC-SEC01-009-S07 @story US-SEC01-009 @ac AC-SEC-PLT-32 @subtask ST-SEC01-009-IN-07
        @owasp A08 AC-SEC-PLT-32  (SC-A08-01)
        In plain words: the image is built in the `imageBuild` stage of the pipeline, from the back-end dockerfile, and nowhere else in the file.
        """
        text = _text()
        stage = _stage(text, "imageBuild")
        assert "docker build" in stage and "backend" in stage
        assert text.count("docker build") == 1, "an image is built outside the imageBuild stage"
