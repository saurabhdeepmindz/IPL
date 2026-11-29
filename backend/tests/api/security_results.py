"""
@file           security_results.py
@module         Security tests
@description    The record of a security run. In plain words: collects the outcome of every test that carries a security test case id (TC-SEC01-nnn-Snn) and writes one results file for the run, to the folder of the sprint (environment variable SEC_RESULTS_DIR) so the proof sits with the release papers.
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-29

@epic           EPIC-SEC-01
@story          US-SEC01-000
@subtask        ST-SEC01-000-BE-02
@lld            LLD-EPIC-SEC-01 v0.2 6
@lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.2.md
@status         built
"""

import datetime
import json
import os
import re
from pathlib import Path

TC_RE = re.compile(r"@tc\s+(TC-SEC01-\d{3}-S\d{2})")
AC_RE = re.compile(r"@ac\s+(AC-SEC-PLT-\d{2})")


class SecurityResults:
    """Keeps one row per security test and writes them at the end of the run."""

    def __init__(self) -> None:
        self.rows: list[dict] = []

    def add(self, nodeid: str, doc: str | None, outcome: str) -> None:
        match = TC_RE.search(doc or "")
        if not match:
            return
        ac = AC_RE.search(doc or "")
        self.rows.append({"tc": match.group(1), "criterion": ac.group(1) if ac else None, "test": nodeid, "outcome": outcome})

    def write(self) -> Path | None:
        if not self.rows:
            return None
        root = os.environ.get("SEC_RESULTS_DIR")
        if not root:
            return None
        stamp = datetime.datetime.now().strftime("%Y-%m-%d_%H%M%S")
        out = Path(root) / stamp
        out.mkdir(parents=True, exist_ok=True)
        passed = sum(1 for r in self.rows if r["outcome"] == "passed")
        (out / "results.json").write_text(json.dumps({"run": stamp, "total": len(self.rows), "passed": passed, "failed": len(self.rows) - passed, "cases": sorted(self.rows, key=lambda r: r["tc"])}, indent=1), encoding="utf-8")
        return out


RESULTS = SecurityResults()
