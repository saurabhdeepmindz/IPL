"""
@file           test_security_session.py
@module         Security tests
@description    Security tests of story US-SEC01-005, sessions and single sign-on. In plain words: an idle session ends, sign-out ends the session on the server, a used refresh value ends the session; the sign-in and reset answers do not tell a wrong code from a wrong password; an unknown or inactive identity from the provider finds no account and no session.
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-29

@epic           EPIC-SEC-01
@story          US-SEC01-005
@subtask        ST-SEC01-005-BE-01
@lld            LLD-EPIC-SEC-01 v0.2 6
@lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.2.md
@status         built
"""

import re
import time

import requests
from conftest import AUTH
from test_auth_sso import callback, start
from test_session_idle import a_session, make_idle, me, refresh


def test_tc_sec01_005_s01(api, db, local_user, grant_role):
    """@tc TC-SEC01-005-S01
    @story US-SEC01-005
    @ac AC-SEC-PLT-29
    @subtask ST-SEC01-005-BE-01
    In plain words: after the idle time the session is refused; a refresh value used twice ends the session; sign-out ends the session on the server.
    """
    _, _, token, cookie = a_session(local_user, grant_role, db)
    make_idle(token, 1)
    time.sleep(2.2)
    assert me(api, token).json()["error"]["code"] == "SESSION_ENDED"
    assert refresh(cookie).status_code == 401
    _, _, token2, cookie2 = a_session(local_user, grant_role, db)
    first = refresh(cookie2)
    assert first.status_code == 200
    assert refresh(cookie2).status_code == 401
    assert me(api, token2).status_code == 401
    _, _, token3, cookie3 = a_session(local_user, grant_role, db)
    assert requests.post(f"{AUTH}/sign-out", headers={"Authorization": f"Bearer {token3}", "Cookie": f"ams_refresh={cookie3}"}, timeout=10).status_code == 204
    assert refresh(cookie3).status_code == 401


def test_tc_sec01_005_s02(local_user):
    """@tc TC-SEC01-005-S02
    @story US-SEC01-005
    @ac AC-SEC-PLT-30
    @subtask ST-SEC01-005-BE-02
    In plain words: a wrong code and a wrong password give the same answer; asking for a reset link for a known and an unknown code give the same answer. (The number of calls that trips the limit is a setting, tested in the Jest cases of the rate limiter; the test environment runs with high limits.)
    """
    _, code = local_user()
    unknown = requests.post(f"{AUTH}/sign-in", json={"employeeCode": "70001", "password": "x"}, timeout=15)
    wrong = requests.post(f"{AUTH}/sign-in", json={"employeeCode": code, "password": "x"}, timeout=15)
    assert unknown.status_code == wrong.status_code == 401 and unknown.json() == wrong.json()
    known = requests.post(f"{AUTH}/password/forgot", json={"employeeCode": code, "email": f"l{code}@example.invalid"}, timeout=15)
    ghost = requests.post(f"{AUTH}/password/forgot", json={"employeeCode": "70001", "email": "nobody@example.invalid"}, timeout=15)
    assert known.status_code == ghost.status_code
    assert set(known.json()["data"]) == set(ghost.json()["data"])


def test_tc_sec01_005_s03(auth_api, local_user):
    """@tc TC-SEC01-005-S03
    @story US-SEC01-005
    @ac AC-SEC-PLT-31
    @subtask ST-SEC01-005-BE-03
    In plain words: an identity the provider confirms but AMS does not know, or knows as inactive, finds no account and gets no cookie; a provider that fails gives the failed state; the password sign-in stays available as the fallback.
    """
    _, inactive = local_user(status="INACTIVE")
    for account in ("ok-70002", f"ok-{inactive}"):
        res = callback(auth_api, start(auth_api), account)
        assert "state=noaccount" in res.headers["location"] and "ams_refresh" not in res.headers.get("set-cookie", "")
    assert "state=failed" in callback(auth_api, start(auth_api), "fail").headers["location"]
    _, code = local_user()
    from conftest import TEST_PASSWORD
    assert requests.post(f"{AUTH}/sign-in", json={"employeeCode": code, "password": TEST_PASSWORD}, timeout=15).status_code == 200
