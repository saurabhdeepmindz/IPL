"""
@file           test_security_csp_report.py
@module         Security tests
@description    The page-policy note route. In plain words: a note is received without a sign-in (both shapes and both content types browsers use), big, broken or too many notes are refused with a plain status, and the API stays up.
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-30

@epic           EPIC-SEC-01
@story          US-SEC01-018
@subtask        ST-SEC01-018-IN-01
@lld            LLD-EPIC-SEC-01 v0.13 §6.23
@lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.13.md
@pseudo-source  docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/tests/api/test_security_csp_report.py
@lld-synced     v0.13
@owasp A05 AC-SEC-PLT-58  (SC-A05-01)
@status         built
"""
import json
import subprocess

import pytest
import requests

NOTE = {"csp-report": {"blocked-uri": "https://evil.example/x.js", "document-uri": "https://ams.example/login", "violated-directive": "script-src"}}
LIST = [{"type": "csp-violation", "body": {"blockedURL": "inline", "documentURL": "https://ams.example/a", "effectiveDirective": "style-src-elem"}}]


@pytest.fixture(autouse=True)
def clean_rate_limits():
    """The route counts notes by address; the counters are cleared before and after (a shared limit is restored, PA rule of R34)."""
    cmd = ["docker", "exec", "backend-redis-1", "sh", "-c", "redis-cli --scan --pattern '*rl:*' | xargs -r redis-cli del"]
    subprocess.run(cmd, capture_output=True, check=False)
    yield
    subprocess.run(cmd, capture_output=True, check=False)


def post(api, body, content_type="application/csp-report"):
    data = body if isinstance(body, (bytes, str)) else json.dumps(body)
    return requests.post(f"{api}/csp-report", data=data, headers={"Content-Type": content_type}, timeout=10)


def test_s01_note_is_received_without_a_sign_in(api):
    """@tc TC-SEC01-018-S01 @story US-SEC01-018 @ac AC-US-SEC01-018-01 @subtask ST-SEC01-018-BE-01
    @owasp A05 AC-SEC-PLT-58  (SC-A05-01)
    In plain words: no token is sent and the route answers 204 with no body, for the report-uri shape (application/csp-report) and the report-to list (application/reports+json) and plain JSON."""
    for body, ctype in ((NOTE, "application/csp-report"), (LIST, "application/reports+json"), (NOTE, "application/json")):
        res = post(api, body, ctype)
        assert res.status_code == 204, (ctype, res.status_code, res.text[:100])
        assert res.text == ""


def test_s02_big_body_is_refused(api):
    """@tc TC-SEC01-018-S02 @story US-SEC01-018 @ac AC-US-SEC01-018-02 @subtask ST-SEC01-018-BE-01
    @owasp A05 AC-SEC-PLT-58  (SC-A05-01)
    In plain words: a body over 8 KB is answered 413 and nothing is kept."""
    big = {"csp-report": {"blocked-uri": "x" * 9000, "document-uri": "y", "violated-directive": "z"}}
    assert post(api, big).status_code == 413


def test_s02_broken_or_empty_body_is_refused(api):
    """@tc TC-SEC01-018-S02 @story US-SEC01-018 @ac AC-US-SEC01-018-02 @subtask ST-SEC01-018-BE-01
    @owasp A05 AC-SEC-PLT-58  (SC-A05-01)
    In plain words: text that is not JSON is answered 400; JSON without a known field is answered 400."""
    assert post(api, "this is not json").status_code == 400
    assert post(api, {"unknown": 1}).status_code == 400


def test_s02_too_many_notes_from_one_address_are_refused(api):
    """@tc TC-SEC01-018-S02 @story US-SEC01-018 @ac AC-US-SEC01-018-02 @subtask ST-SEC01-018-BE-01
    @owasp A05 AC-SEC-PLT-58  (SC-A05-01)
    In plain words: after 30 notes in a minute from one address the route answers 429, and the API still answers other calls."""
    codes = [post(api, NOTE).status_code for _ in range(35)]
    assert codes[:30] == [204] * 30, codes[:31]
    assert 429 in codes[30:], codes
    assert requests.get(f"{api}/health", timeout=10).status_code == 200


HOSTILE = ["a\x00b", "x\r\nSet-Cookie: a=b", "<script>alert(1)</script>", "' OR '1'='1' --", "\u202e\u001f", "{{7*7}}${7*7}"]


@pytest.mark.parametrize("hostile", HOSTILE)
def test_s02_hostile_text_never_makes_the_route_fail(api, hostile):
    """@tc TC-SEC01-018-S02 @story US-SEC01-018 @ac AC-US-SEC01-018-02 @subtask ST-SEC01-018-IN-01
    @owasp A05 AC-SEC-PLT-58  (SC-A05-01)
    In plain words: hostile strings in the three fields (the sweep of R34 applied to the one public route that takes a body) never give 5xx."""
    res = post(api, {"csp-report": {"blocked-uri": hostile, "document-uri": hostile, "violated-directive": hostile}})
    assert res.status_code < 500, (hostile, res.status_code)
