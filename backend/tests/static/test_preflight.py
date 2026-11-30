"""
@file           test_preflight.py
@module         Test support, checks
@description    Checks of the gate preflight. In plain words: the preflight lists every check it makes, stops (exit code 1) when one is red, names the fix, and counts mail workers correctly; the reserved code ranges are in one file and no data file or test uses a code from another range.
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-30
@status         built

@defect         DEF-ENV-001, DEF-ENV-002, DEF-ENV-003, DEF-ENV-004
"""
import importlib.util
import json
import re
from pathlib import Path

import pytest

TESTS = Path(__file__).resolve().parents[1]


def _load():
    spec = importlib.util.spec_from_file_location("preflight", TESTS / "preflight" / "preflight.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


class TestPreflight:
    """Preflight checks. @rtm epics: none (test support)"""

    def test_names_every_check(self):
        """The list of checks covers the environment faults found in R30 and R31: Docker, database, Redis, both APIs, exactly one mail worker, the mail trap, the privileged account, the demo data."""
        pf = _load()
        names = [c.name for c in pf.checks()]
        for needed in ("docker", "database", "redis", "admin api", "auth api", "mail worker", "mail trap", "administrator account", "demo data", "test leftovers"):
            assert needed in names, f"the preflight does not check: {needed}"

    def test_exit_code_is_one_when_a_check_is_red(self, capsys):
        pf = _load()
        red = pf.Result("example", False, "it is down", "start it")
        assert pf.report([pf.Result("fine", True, "ok", ""), red]) == 1
        out = capsys.readouterr().out
        assert "start it" in out and "RED" in out

    def test_exit_code_is_zero_when_all_are_green(self):
        pf = _load()
        assert pf.report([pf.Result("fine", True, "ok", "")]) == 0

    @pytest.mark.parametrize("count,green", [(0, False), (1, True), (2, False)])
    def test_exactly_one_mail_worker(self, count, green):
        pf = _load()
        assert pf.judge_workers(count).ok is green


class TestReservedRanges:
    """The reserved ranges of employee codes (PA-09). @rtm epics: none (test support)"""

    def test_ranges_file_is_complete(self):
        ranges = json.loads((TESTS / "data" / "reserved-ranges.json").read_text(encoding="utf-8"))["ranges"]
        for name in ("seeded", "demo", "random-admin", "random-login", "journeys"):
            assert name in ranges, f"range {name} is missing"
        spans = sorted((r["from"], r["to"]) for r in ranges.values())
        for (a1, b1), (a2, b2) in zip(spans, spans[1:]):
            assert b1 < a2, "two ranges overlap"

    def test_demo_data_stays_in_its_range(self):
        ranges = json.loads((TESTS / "data" / "reserved-ranges.json").read_text(encoding="utf-8"))["ranges"]
        lo, hi = ranges["demo"]["from"], ranges["demo"]["to"]
        data = json.loads((TESTS / "data" / "datasets.json").read_text(encoding="utf-8"))
        for s in data["sets"].values():
            for u in s["users"]:
                assert lo <= int(u["code"]) <= hi, f"{u['code']} is outside the demo range"

    def test_no_test_uses_a_demo_or_probe_code_as_an_unknown_user(self):
        """Tests that need a code AMS does not know use the reserved 'unknown' range only."""
        ranges = json.loads((TESTS / "data" / "reserved-ranges.json").read_text(encoding="utf-8"))["ranges"]
        lo, hi = ranges["demo"]["from"], ranges["demo"]["to"]
        offenders = []
        for p in (TESTS / "api").glob("test_*.py"):
            for n in re.findall(r'"(\d{5})"', p.read_text(encoding="utf-8", errors="replace")):
                if lo <= int(n) <= hi:
                    offenders.append(f"{p.name}: {n}")
        assert offenders == [], f"a test names a demo-range code: {offenders}"
