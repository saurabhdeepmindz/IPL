"""
@file          test_security_cookies.py
@module        Security tests, cookies

@description
Cookie tests. In plain words: the refresh cookie is locked down and a sign-in always starts a new session.

@author        Deepmindz AMS team
@version       0.1.0
@since         2026-11-29

@story         US-SEC01-014
@subtask       ST-SEC01-014-BE-03, ST-SEC01-014-BE-06
@lld           LLD-EPIC-SEC-01 v0.10 §6.17
@lld-file      docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
@pseudo-source docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/tests/api/test_security_cookies.py
@lld-synced    v0.10
@status        built
"""

import re
from pathlib import Path

import requests
from conftest import AUTH, TEST_PASSWORD
from test_me_context import user_with
from test_session_idle import refresh

UTIL = Path(__file__).resolve().parents[2] / "apps" / "auth-apis" / "src" / "utils" / "session-cookie.util.ts"


def _sign_in(code: str, cookie: str | None = None) -> requests.Response:
    headers = {"Cookie": f"ams_refresh={cookie}"} if cookie else {}
    return requests.post(f"{AUTH}/sign-in", json={"employeeCode": code, "password": TEST_PASSWORD}, headers=headers, timeout=15)


def _set_cookies(res: requests.Response) -> dict[str, str]:
    """Every Set-Cookie line of the answer, by cookie name."""
    lines = res.raw.headers.getlist("Set-Cookie")
    return {line.split("=", 1)[0]: line for line in lines}


def _value(line: str) -> str:
    return line.split("=", 1)[1].split(";", 1)[0]


class TestCookieAttributes:
    """TestCookieAttributes.

    In plain words: SC-A07-06: the refresh cookie is HttpOnly and SameSite Strict (Secure outside development and test) and a sign-in always starts a new session.

    @rtm
      epics: EPIC-SEC-01
      stories: US-SEC01-014
      workflows: none (platform)
    @owasp A07 AC-SEC-PLT-51  (SC-A07-06)
    """

    def test_refresh_cookie_flags(self, db, local_user, grant_role):
        """@tc TC-SEC01-014-S03 @story US-SEC01-014 @ac AC-US-SEC01-014-03 @subtask ST-SEC01-014-BE-03
        @owasp A07 AC-SEC-PLT-51  (SC-A07-06)
        In plain words: the refresh cookie is HttpOnly and SameSite Strict on the Auth API path; the session marker holds no secret; Secure is on whenever the environment is not development or test.
        """
        _, code = user_with(local_user, grant_role, db, {"IPL": ["INITIATOR"]})
        cookies = _set_cookies(_sign_in(code))
        refresh_line, marker_line = cookies["ams_refresh"], cookies["ams_session"]
        assert "HttpOnly" in refresh_line and "SameSite=Strict" in refresh_line and "Path=/api/v1/auth" in refresh_line, refresh_line
        assert _value(marker_line) == "1", "the session marker must hold no secret"
        assert "SameSite=Strict" in marker_line, marker_line
        source = UTIL.read_text(encoding="utf-8")
        assert re.search(r"return !\[.dev., .test.\]\.includes\(", source), "Secure must be on for every environment except development and test"
        assert source.count("secure: secure()") >= 2, "both cookies must take their Secure flag from secure()"

    def test_new_session_at_sign_in(self, db, local_user, grant_role):
        """@tc TC-SEC01-014-S03 @story US-SEC01-014 @ac AC-US-SEC01-014-03 @subtask ST-SEC01-014-BE-03
        @owasp A07 AC-SEC-PLT-51  (SC-A07-06)
        In plain words: a session value that the caller brings to the sign-in is never adopted; every sign-in issues a new value.
        """
        _, code = user_with(local_user, grant_role, db, {"IPL": ["INITIATOR"]})
        planted = "attackerchosenvalue0123456789abcdefghijkl"
        res = _sign_in(code, cookie=planted)
        assert res.status_code == 200, res.text
        issued = _value(_set_cookies(res)["ams_refresh"])
        assert issued != planted, "the sign-in adopted a session value chosen by the caller"
        assert refresh(planted).status_code == 401, "a planted session value must not be a valid session"
        again = _value(_set_cookies(_sign_in(code))["ams_refresh"])
        assert again != issued, "two sign-ins issued the same session value"
