"""
@file           test_security_threat_note.py
@module         Security tests
@description    Security test of story US-SEC01-012, threat notes. In plain words: the threat note of the sign-in flow exists and has the headings the baseline asks for (assets, entry points, threats, controls with their criterion ids, residual risk).
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-29

@epic           EPIC-SEC-01
@story          US-SEC01-012
@subtask        ST-SEC01-012-IN-01
@lld            LLD-EPIC-SEC-01 v0.4 6
@lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.4.md
@status         built
"""

import re
from pathlib import Path

NOTE = Path(__file__).resolve().parents[4] / "docs" / "modules" / "LGN" / "lld" / "EPIC-LGN-01" / "THREAT-NOTE-sign-in-v0.1.md"


def test_tc_sec01_012_s01():
    """@tc TC-SEC01-012-S01
    @story US-SEC01-012
    @ac AC-SEC-PLT-19
    @subtask ST-SEC01-012-IN-01
    In plain words: the sign-in threat note exists, has its sections, and names at least eight controls by their criterion id.
    """
    text = NOTE.read_text(encoding="utf-8")
    for heading in ("## 1. What is protected", "## 2. Entry points", "## 3. Threats and controls", "## 4. Residual risk"):
        assert heading in text, heading
    assert len(set(re.findall(r"AC-SEC-PLT-\d{2}", text))) >= 8
