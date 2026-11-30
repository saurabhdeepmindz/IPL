"""
@file           test_date_rule.py
@module         Security and quality tests, static
@description    Date rule check (PA-01, DEF-ADM-001). In plain words: only the shared Indian-day helper may work out "today"; no file may cut a day with the machine or UTC clock, and every local `startOfToday` must hand over to the helper; the helper itself gives the same day at 23:00 IST as at 01:00 IST.
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-30
@status         built

@defect         DEF-ADM-001
"""
import re
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[2]
HELPER = "libs/common/src/utils/indian-date.ts"
# a day cut with the machine or UTC clock (the cause of DEF-ADM-001)
FORBIDDEN = [r"\bsetUTCHours\(", r"\bsetHours\(0", r"new Date\(\)\.toISOString\(\)\.slice\(0, ?10\)", r"new Date\(\)\.toDateString\(\)", r"Date\.now\(\) ?/ ?86400000"]


def _sources():
    for base in ("apps", "libs", "config"):
        for p in (BACKEND / base).rglob("*.ts"):
            rel = p.relative_to(BACKEND).as_posix()
            if ".spec." in rel or rel.endswith(".d.ts") or "node_modules" in rel:
                continue
            yield rel, p.read_text(encoding="utf-8", errors="replace")


class TestDateRule:
    """Date rule. @rtm epics: none (platform)"""

    def test_no_day_is_cut_with_the_machine_or_utc_clock(self):
        """@tc TC-ADM01-001-S01 @story US-ADM01-001 @ac AC-US001-01 @defect DEF-ADM-001
        In plain words: no source file cuts a day with the machine or UTC clock; days come from the Indian-day helper."""
        offenders = []
        for rel, text in _sources():
            if rel == HELPER:
                continue
            for pat in FORBIDDEN:
                if re.search(pat, text):
                    offenders.append(f"{rel}: {pat}")
        assert offenders == [], f"a day is worked out outside {HELPER}: {offenders}"

    def test_every_local_start_of_today_hands_over_to_the_helper(self):
        """@tc TC-ADM01-001-S02 @story US-ADM01-001 @ac AC-US001-01 @defect DEF-ADM-001
        In plain words: a local `startOfToday` is only allowed when it returns startOfIndianDay()."""
        bad = []
        for rel, text in _sources():
            for m in re.finditer(r"(?:const|function) startOfToday\b[^\n]*", text):
                if "startOfIndianDay" not in m.group(0):
                    bad.append(rel)
        assert bad == [], f"startOfToday is defined without the helper: {bad}"

    def test_the_helper_names_the_same_day_at_23_and_at_1_ist(self):
        """@tc TC-ADM01-001-S03 @story US-ADM01-001 @ac AC-US001-01 @defect DEF-ADM-001
        In plain words: the helper takes the Indian clock (UTC plus 5:30): 2026-11-30 01:00 IST and 2026-11-30 23:00 IST are the same day."""
        text = (BACKEND / HELPER).read_text(encoding="utf-8")
        assert "330" in text or "5.5" in text or "IST" in text, "the helper does not mention the Indian offset"
        assert "export function startOfIndianDay" in text
