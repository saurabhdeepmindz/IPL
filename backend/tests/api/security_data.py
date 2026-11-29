"""
@file           security_data.py
@module         Security tests
@description    The shared data and client of the security tests. In plain words: hostile strings (injection, script, oversize, unicode) and a small client that sends calls with a token and an address of its own, so a security test never shares a rate-limit key with another test.
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-29

@epic           EPIC-SEC-01
@story          US-SEC01-000
@subtask        ST-SEC01-000-BE-01
@lld            LLD-EPIC-SEC-01 v0.2 6
@lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.2.md
@status         built
"""

import uuid

import requests


class HostileStrings:
    """Strings that must be refused or kept as plain text, never run."""

    INJECTION = ["'; DROP TABLE users; --", "1 OR 1=1", '" OR ""="', "admin'--", "x'); DELETE FROM roles; --"]
    SCRIPT = ["<script>alert(1)</script>", "<img src=x onerror=alert(1)>", "javascript:alert(1)", "{{7*7}}", "${7*7}"]
    OVERSIZE = ["A" * 5000, "B" * 20000]
    UNICODE = ["\u202eevil", "\uff21\uff22\uff23", "\u0000hidden", "\u00e9\u0301"]

    @classmethod
    def all(cls) -> list[str]:
        return cls.INJECTION + cls.SCRIPT + cls.OVERSIZE + cls.UNICODE


class SecurityClient:
    """Calls an API as one user. Every client has its own address header, so the limit key of one test is never the key of another."""

    def __init__(self, base: str, token: str | None = None):
        self.base = base.rstrip("/")
        self.token = token
        self.address = f"10.{uuid.uuid4().int % 250}.{uuid.uuid4().int % 250}.{uuid.uuid4().int % 250}"

    def call(self, method: str, path: str, **kw) -> requests.Response:
        headers = dict(kw.pop("headers", {}))
        headers.setdefault("X-Forwarded-For", self.address)
        if self.token:
            headers.setdefault("Authorization", f"Bearer {self.token}")
        return requests.request(method, f"{self.base}{path}", headers=headers, timeout=15, **kw)

    def get(self, path: str, **kw) -> requests.Response:
        return self.call("GET", path, **kw)

    def post(self, path: str, **kw) -> requests.Response:
        return self.call("POST", path, **kw)
