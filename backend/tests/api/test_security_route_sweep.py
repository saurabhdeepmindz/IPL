"""
@file           test_security_route_sweep.py
@module         Security tests
@description    Hostile-input sweep over every route (PA-03, DEF-SEC-001). In plain words: one test reads the route list of the access pack and sends the same hostile strings to every route (in the path, in the search word and in every text field of the body); no route may answer 5xx or show a stack, a query or a library name.
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-30
@status         built

@epic           EPIC-SEC-01
@story          US-SEC01-002
@defect         DEF-SEC-001
@owasp          A03 AC-SEC-PLT-11  (SC-A03-01)
"""
import re
import subprocess

import pytest
import requests

from conftest import bearer
from rbac_routes import ROUTES, UNKNOWN_ROLE, UNKNOWN_USER

@pytest.fixture(autouse=True, scope="module")
def clean_rate_limits():
    """The sweep sends many calls as the Administrator (import routes have a rate limit). In plain words: the rate-limit counters are cleared before and after the sweep so that later tests (for example the import limit test) start clean (found in the R34 gate: TC import 429)."""
    cmd = ["docker", "exec", "backend-redis-1", "sh", "-c", "redis-cli --scan --pattern '*rl:*' | xargs -r redis-cli del"]
    subprocess.run(cmd, capture_output=True, check=False)
    yield
    subprocess.run(cmd, capture_output=True, check=False)


HOSTILE = [
    "a\x00b",                      # NUL character (DEF-SEC-001)
    "x\r\nSet-Cookie: a=b",        # header break
    "<script>alert(1)</script>",   # markup
    "' OR '1'='1' --",             # SQL quote
    "‮\u0000\u001f",          # control and direction characters
    "A" * 5000,                    # very long
    "{{7*7}}${7*7}",               # template syntax
]
LEAKS = re.compile(r"(at \S+ \(|node_modules|prisma|SELECT |INSERT |stack|\.ts:\d+)", re.I)
TEXT_FIELDS = ["employeeCode", "fullName", "name", "email", "mobile", "reason", "note", "description", "companyCode", "q", "search", "status", "type", "department", "designation", "reportingManagerCode", "sort"]


def _body(value: str) -> dict:
    return {f: value for f in TEXT_FIELDS} | {"employeeCodes": [value], "permissions": [], "users": []}


# DEF-SEC-005 (found by this sweep, 30 Nov 2026): a NUL or control character in a path identifier makes four routes answer 500; strict expected failure until the fix is merged
OPEN_DEF_SEC_005 = {"nul", "control"}
_cases = [pytest.param(h, id=i, marks=pytest.mark.xfail(strict=True, reason="DEF-SEC-005")) if i in OPEN_DEF_SEC_005 else pytest.param(h, id=i)
          for h, i in zip(HOSTILE, ["nul", "header-break", "markup", "sql", "control", "long", "template"])]


@pytest.mark.parametrize("hostile", _cases)
def test_route_sweep_never_answers_5xx(api, admin_token, hostile):
    """@tc TC-SEC01-002-S08 @story US-SEC01-002 @ac AC-SEC-PLT-11 @defect DEF-SEC-001
    @owasp A03 AC-SEC-PLT-11  (SC-A03-01)
    In plain words: every route of the access pack, called as the Administrator with the hostile string in the path, the query and the body, answers a clean 2xx or 4xx and never shows a stack or a query."""
    head = bearer(admin_token)
    failures = []
    for route in ROUTES:
        path = route.path.replace(UNKNOWN_USER, "ZZ999").replace(UNKNOWN_ROLE, "00000000-0000-4000-8000-000000000000")
        calls = [(path, {"params": {"q": hostile, "search": hostile, "status": hostile}} if route.method == "GET" else {"json": _body(hostile)})]
        if "ZZ999" in path:
            calls.append((path.replace("ZZ999", requests.utils.quote(hostile, safe="")), {"json": {}} if route.method != "GET" else {}))
        for p, kw in calls:
            try:
                res = requests.request(route.method, f"{api}{p}", headers=head, timeout=20, **kw)
            except requests.exceptions.RequestException as e:  # an invalid URL is refused by the client itself: not a server fault
                if "Invalid" in str(e) or "InvalidURL" in type(e).__name__:
                    continue
                failures.append(f"{route.method} {p[:50]}: {type(e).__name__}")
                continue
            if res.status_code >= 500:
                failures.append(f"{route.method} {route.path} -> {res.status_code}")
            elif LEAKS.search(res.text[:2000]):
                failures.append(f"{route.method} {route.path} leaks: {res.text[:80]}")
    assert failures == [], f"hostile input ({hostile[:12]!r}) broke routes: {failures[:8]}"
