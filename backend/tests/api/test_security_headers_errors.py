"""
@file           test_security_headers_errors.py
@module         Security tests
@description    Security tests of story US-SEC01-007, API headers, cross-origin rules and error bodies. In plain words: every API response carries the header set and no framework signature; an origin that is not listed gets no cross-origin permission; forced errors show no stack, path or library text; no tracked file holds a production value.
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-29

@epic           EPIC-SEC-01
@story          US-SEC01-007
@subtask        ST-SEC01-007-BE-05
@lld            LLD-EPIC-SEC-01 v0.2 6
@lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.2.md
@status         built
"""

import re
import subprocess
from pathlib import Path

import requests
from conftest import API, AUTH, bearer

AUTH_ROOT = AUTH.rsplit("/auth", 1)[0]
HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Cache-Control": "no-store",
}
SAMPLE = [
    ("GET", f"{API}/health", None),
    ("GET", f"{API}/users", None),  # 401
    ("GET", f"{API}/no-such-route", None),  # 404
    ("POST", f"{AUTH_ROOT}/auth/sign-in", {}),  # 422
    ("GET", f"{AUTH_ROOT}/auth/public-config", None),
    ("GET", f"{AUTH_ROOT}/health", None),
]
ROOT = Path(__file__).resolve().parents[2]


def test_tc_sec01_007_s01():
    """@tc TC-SEC01-007-S01
    @story US-SEC01-007
    @ac AC-SEC-PLT-20
    @subtask ST-SEC01-007-BE-05
    In plain words: a sample of answers from both APIs (success, 401, 404, 422) carries the full header set and no X-Powered-By.
    """
    for method, url, body in SAMPLE:
        res = requests.request(method, url, json=body, timeout=15)
        for name, value in HEADERS.items():
            assert res.headers.get(name) == value, f"{method} {url} ({res.status_code}) lacks {name}"
        assert "default-src 'none'" in res.headers.get("Content-Security-Policy", ""), url
        assert "max-age=" in res.headers.get("Strict-Transport-Security", ""), url
        assert "X-Powered-By" not in res.headers, url


def test_tc_sec01_007_s02():
    """@tc TC-SEC01-007-S02
    @story US-SEC01-007
    @ac AC-SEC-PLT-21
    @subtask ST-SEC01-007-BE-05
    In plain words: the web app's origin gets cross-origin permission with credentials; an origin that is not on the list gets none, also on the pre-flight request.
    """
    good = requests.get(f"{API}/health", headers={"Origin": "http://localhost:3001"}, timeout=10)
    assert good.headers.get("Access-Control-Allow-Origin") == "http://localhost:3001" and good.headers.get("Access-Control-Allow-Credentials") == "true"
    for origin in ("https://evil.example", "http://localhost:3002", "null"):
        bad = requests.get(f"{API}/health", headers={"Origin": origin}, timeout=10)
        assert bad.headers.get("Access-Control-Allow-Origin") is None, origin
        pre = requests.options(f"{API}/users", headers={"Origin": origin, "Access-Control-Request-Method": "GET"}, timeout=10)
        assert pre.headers.get("Access-Control-Allow-Origin") is None, origin


def test_tc_sec01_007_s03(admin_token):
    """@tc TC-SEC01-007-S03
    @story US-SEC01-007
    @ac AC-SEC-PLT-23
    @subtask ST-SEC01-007-BE-05
    In plain words: forced errors (a broken body, an unknown route, a refused call, a bad identifier) answer with the standard body only: no stack, no file path, no library or database words.
    """
    head = {**bearer(admin_token), "Content-Type": "application/json"}
    forced = [
        requests.post(f"{API}/users", data="{not json", headers=head, timeout=10),
        requests.get(f"{API}/no-such-route", timeout=10),
        requests.get(f"{API}/roles/not-a-uuid", headers=bearer(admin_token), timeout=10),
        requests.get(f"{API}/users", headers={"Authorization": "Bearer garbage"}, timeout=10),
        requests.post(f"{AUTH_ROOT}/auth/sign-in", data="[[[", headers={"Content-Type": "application/json"}, timeout=10),
    ]
    for res in forced:
        assert res.status_code in (400, 401, 404, 422), (res.url, res.status_code)
        body = res.json()
        assert set(body) == {"error"} and set(body["error"]) <= {"code", "message", "fields", "details"}, body
        text = res.text
        for forbidden in ("node_modules", "at Object.", "at async", ".ts:", "C:\\", "prisma", "PrismaClient", "SELECT ", "stack"):
            assert forbidden not in text, f"{res.url} shows {forbidden!r}: {text[:200]}"


def test_tc_sec01_007_s04():
    """@tc TC-SEC01-007-S04
    @story US-SEC01-007
    @ac AC-SEC-PLT-24
    @subtask ST-SEC01-007-BE-04
    In plain words: no environment file is tracked in the repository (only the example), the example holds placeholders only, and no source file of the back end holds a private key or an access key.
    """
    tracked = subprocess.run(["git", "ls-files"], cwd=ROOT.parent, capture_output=True, text=True, timeout=60).stdout.splitlines()
    envs = [f for f in tracked if re.search(r"(^|/)\.env(\.[^/]*)?$", f) and not f.endswith(".env.example")]
    assert envs == [], f"environment files are tracked: {envs}"
    for example in ROOT.rglob(".env.example"):
        if "node_modules" in example.parts:
            continue
        for line in example.read_text(encoding="utf-8").splitlines():
            key, _, value = line.partition("=")
            if re.search(r"SECRET|PASSWORD|TOKEN|KEY", key, re.I) and value.strip():
                assert re.fullmatch(r"(change[-_ ]?me|<.*>|your[-_ ].*|example.*|xxx+|dev[-_ ].*|)", value.strip().strip('"\''), re.I), f"{example.name}: {key} holds a real-looking value"
    patterns = [r"-----BEGIN (RSA |EC )?PRIVATE KEY-----", r"AKIA[0-9A-Z]{16}"]
    hits = []
    for p in list((ROOT / "apps").rglob("*.ts")) + list((ROOT / "libs").rglob("*.ts")) + list((ROOT / "config").rglob("*.ts")):
        if "generated" in p.parts:
            continue
        text = p.read_text(encoding="utf-8")
        hits += [f"{p.relative_to(ROOT)}: {pat}" for pat in patterns if re.search(pat, text)]
    assert hits == [], hits
