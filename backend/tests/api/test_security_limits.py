"""
@file           test_security_limits.py
@module         Security tests
@description    Security tests of story US-SEC01-002, sort whitelist and business limits. In plain words: a sort name that is not on the list is refused with 422; a user who calls a search route more often than the limit is refused with 429 and the time to wait; the numbers are settings (B-08).
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-29

@epic           EPIC-SEC-01
@story          US-SEC01-002
@subtask        ST-SEC01-002-BE-06
@lld            LLD-EPIC-SEC-01 v0.2 6
@lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.2.md
@status         built
"""

import os

import requests
from conftest import bearer

SEARCH_LIMIT = int(os.environ.get("SEC_SEARCH_LIMIT", "120"))


def test_tc_sec01_002_s03(api, admin_token):
    """@tc TC-SEC01-002-S03
    @story US-SEC01-002
    @ac AC-SEC-PLT-15
    @subtask ST-SEC01-002-BE-06
    In plain words: a sort on the list passes; a column name that is not on the list, a wrong direction and SQL-looking text are refused with 422 naming the field sort.
    """
    head = bearer(admin_token)
    for good in ("name:asc", "employeeCode:desc", "status:asc", "department:asc"):
        assert requests.get(f"{api}/users", params={"sort": good}, headers=head, timeout=10).status_code == 200, good
    for bad in ("password_hash:asc", "name:sideways", "name; DROP TABLE users", "name:asc:x", "id"):
        res = requests.get(f"{api}/users", params={"sort": bad}, headers=head, timeout=10)
        assert res.status_code == 422 and "sort" in str(res.json()["error"]["fields"]), f"{bad!r} answered {res.status_code}"


def test_tc_sec01_002_s04(api, sign_in, made):
    """@tc TC-SEC01-002-S04
    @story US-SEC01-002
    @ac AC-SEC-PLT-18
    @subtask ST-SEC01-002-BE-06
    In plain words: a user who calls the user search more often than the limit in a minute gets 429 RATE_LIMITED with the seconds to wait; another user is not affected; the list still answers within the limit.
    """
    role_id, _ = made.role({"users.view": "COMPANY"})
    _, first_code = made.user(role_id)
    _, second_code = made.user(role_id)
    first, second = bearer(sign_in(first_code)), bearer(sign_in(second_code))
    answers = [requests.get(f"{api}/users", params={"pageSize": 1}, headers=first, timeout=10).status_code for _ in range(SEARCH_LIMIT)]
    assert set(answers) == {200}
    over = requests.get(f"{api}/users", params={"pageSize": 1}, headers=first, timeout=10)
    assert over.status_code == 429 and over.json()["error"]["code"] == "RATE_LIMITED"
    assert 0 < over.json()["error"]["details"]["retryAfterSeconds"] <= 60
    assert requests.get(f"{api}/users", params={"pageSize": 1}, headers=second, timeout=10).status_code == 200
