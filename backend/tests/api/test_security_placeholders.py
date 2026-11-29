"""
@file           test_security_placeholders.py
@module         Security tests
@description    Placeholders of stories US-SEC01-010 and US-SEC01-011. In plain words: six security tests that cannot run until the workflow engine and the document services are built; each is a named skip that says which epic must answer it (TBD-SEC01-01 workflow, TBD-SEC01-02 documents). The assumed classes are WorkflowTransitionPort (assertAllowed, assertHolder, claimOnce) and FileSafetyChecker, StoredFileChecksum, SignatureVerifier.
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-29

@epic           EPIC-SEC-01
@story          US-SEC01-010
@subtask        ST-SEC01-010-IN-01
@lld            LLD-EPIC-SEC-01 v0.4 6
@lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.4.md
@status         built
"""

import pytest

WORKFLOW = "TBD-SEC01-01: waits for the first workflow EPIC (assumed port WorkflowTransitionPort in libs/workflow, not built)"
DOCUMENTS = "TBD-SEC01-02: waits for the document EPIC (assumed classes in libs/documents and libs/security, not built)"


def test_tc_sec01_010_s01():
    """@tc TC-SEC01-010-S01
    @story US-SEC01-010
    @ac AC-SEC-PLT-04
    @subtask ST-SEC01-010-IN-01
    In plain words: only the holder of the current position may act on a proposal.
    """
    pytest.skip(WORKFLOW)


def test_tc_sec01_010_s02():
    """@tc TC-SEC01-010-S02
    @story US-SEC01-010
    @ac AC-SEC-PLT-16
    @subtask ST-SEC01-010-IN-01
    In plain words: a status change follows the one state machine; any other change is refused.
    """
    pytest.skip(WORKFLOW)


def test_tc_sec01_010_s03():
    """@tc TC-SEC01-010-S03
    @story US-SEC01-010
    @ac AC-SEC-PLT-17
    @subtask ST-SEC01-010-IN-01
    In plain words: a repeated or double-submitted action has no second effect.
    """
    pytest.skip(WORKFLOW)


def test_tc_sec01_011_s01():
    """@tc TC-SEC01-011-S01
    @story US-SEC01-011
    @ac AC-SEC-PLT-14
    @subtask ST-SEC01-011-IN-01
    In plain words: a file of the wrong type, size or content is refused at upload.
    """
    pytest.skip(DOCUMENTS)


def test_tc_sec01_011_s02():
    """@tc TC-SEC01-011-S02
    @story US-SEC01-011
    @ac AC-SEC-PLT-33
    @subtask ST-SEC01-011-IN-01
    In plain words: a stored file whose content changed is refused (checksum).
    """
    pytest.skip(DOCUMENTS)


def test_tc_sec01_011_s03():
    """@tc TC-SEC01-011-S03
    @story US-SEC01-011
    @ac AC-SEC-PLT-35
    @subtask ST-SEC01-011-IN-01
    In plain words: a document changed after it was signed fails the signature check.
    """
    pytest.skip(DOCUMENTS)
