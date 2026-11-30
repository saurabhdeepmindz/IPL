"""
@file           test_csp_summary.py
@module         Security tests, scripts
@description    The weekly summary script of the page-policy notes. In plain words: it reads a sample log, writes the summary file, groups by blocked source with a count and the pages, marks browser add-on sources as noise, ignores lines older than seven days and names the real sources.
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-30

@epic           EPIC-SEC-01
@story          US-SEC01-018
@subtask        ST-SEC01-018-BE-02
@lld            LLD-EPIC-SEC-01 v0.13 §6.23
@lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.13.md
@owasp A05 AC-SEC-PLT-58  (SC-A05-01)
@status         built
"""
import json
import subprocess
from datetime import datetime, timedelta, timezone
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[2]
SCRIPT = BACKEND / "scripts" / "csp-summary.js"


def _line(blocked, page, directive, days_ago=1):
    at = (datetime.now(timezone.utc) - timedelta(days=days_ago)).isoformat()
    return "csp-report " + json.dumps({"at": at, "blockedUri": blocked, "documentUri": page, "violatedDirective": directive})


def _run(tmp_path, lines):
    log = tmp_path / "api.log"
    log.write_text("\n".join(["2026-11-30 INFO some other line"] + lines) + "\n", encoding="utf-8")
    out = tmp_path / "out"
    out.mkdir()
    res = subprocess.run(["node", str(SCRIPT), "--log", str(log), "--out", str(out), "--date", "2026-12-07"], capture_output=True, text=True, timeout=60)
    return res, out / "CSP-REPORTS-2026-12-07.md"


def test_s03_summary_lists_sources_with_counts_and_pages(tmp_path):
    """@tc TC-SEC01-018-S03 @story US-SEC01-018 @ac AC-US-SEC01-018-03 @subtask ST-SEC01-018-BE-02
    @owasp A05 AC-SEC-PLT-58  (SC-A05-01)
    In plain words: each blocked source appears once with its count and the pages it was seen on."""
    lines = [_line("https://cdn.real.example/lib.js", "https://ams/login", "script-src")] * 3 + [_line("https://cdn.real.example/lib.js", "https://ams/users", "script-src")]
    res, md = _run(tmp_path, lines)
    assert res.returncode == 0, res.stderr
    text = md.read_text(encoding="utf-8")
    assert "cdn.real.example/lib.js" in text and "| 4 |" in text
    assert "https://ams/login" in text and "https://ams/users" in text


def test_s03_add_ons_are_noise_and_old_lines_are_left_out(tmp_path):
    """@tc TC-SEC01-018-S03 @story US-SEC01-018 @ac AC-US-SEC01-018-03 @subtask ST-SEC01-018-BE-02
    @owasp A05 AC-SEC-PLT-58  (SC-A05-01)
    In plain words: chrome-extension, moz-extension, about, data and blob sources are listed as noise; a line older than seven days is not counted; the verdict says whether a real source remains."""
    lines = [_line("chrome-extension://abc/x.js", "https://ams/a", "script-src"), _line("data", "https://ams/a", "img-src"), _line("https://old.example/o.js", "https://ams/a", "script-src", days_ago=30)]
    res, md = _run(tmp_path, lines)
    text = md.read_text(encoding="utf-8")
    assert "noise" in text.lower() and "old.example" not in text
    assert "no real source" in text.lower()


def test_s03_real_source_changes_the_verdict(tmp_path):
    """@tc TC-SEC01-018-S03 @story US-SEC01-018 @ac AC-US-SEC01-018-03 @subtask ST-SEC01-018-BE-02
    @owasp A05 AC-SEC-PLT-58  (SC-A05-01)
    In plain words: with a real source in the week the verdict names it and says the two clean weeks start again."""
    res, md = _run(tmp_path, [_line("https://real.example/a.js", "https://ams/a", "script-src")])
    text = md.read_text(encoding="utf-8").lower()
    assert "real source" in text and "real.example" in text and "start again" in text
