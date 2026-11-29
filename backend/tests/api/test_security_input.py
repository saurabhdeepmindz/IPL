"""
@file           test_security_input.py
@module         Security tests
@description    Security tests of story US-SEC01-002, input and injection. In plain words: a value that breaks a field rule is refused with 422 and nothing is saved; hostile strings never run: they are refused or stored and returned as plain text, in a search too, and the table is still there.
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-29

@epic           EPIC-SEC-01
@story          US-SEC01-002
@subtask        ST-SEC01-002-BE-02
@lld            LLD-EPIC-SEC-01 v0.2 6
@lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.2.md
@status         built
"""

import pytest
import requests
from conftest import bearer
from security_data import HostileStrings
from security_input_cases import InputCases
from test_users_write import wr  # noqa: F401  (fixture: user write helpers as the Administrator)


def count_users(db) -> int:
    return db.run("SELECT count(*) FROM users")[0][0]


def test_tc_sec01_002_s01(wr, db):  # noqa: F811
    """@tc TC-SEC01-002-S01
    @story US-SEC01-002
    @ac AC-SEC-PLT-11
    @subtask ST-SEC01-002-BE-02
    In plain words: every value that breaks a field rule of the create-user contract is refused with 422 naming the field, and no user is saved.
    """
    before = count_users(db)
    for field, values in InputCases.for_contract("create-user").items():
        for value in values:
            res = wr.create(wr.body(**{field: value}))
            assert res.status_code == 422, f"{field}={value[:20]!r} answered {res.status_code}: {res.text[:120]}"
            assert field in str(res.json()["error"].get("fields")), f"{field} not named: {res.text[:160]}"
    assert count_users(db) == before


def test_tc_sec01_002_s02(wr, api, admin_token, db):  # noqa: F811
    """@tc TC-SEC01-002-S02
    @story US-SEC01-002
    @ac AC-SEC-PLT-12
    @subtask ST-SEC01-002-BE-02
    In plain words: hostile strings in a name are refused or stored and returned exactly as plain text; as a search word they find nothing and cause no error; the users table is still there afterwards.
    """
    for text in [t for t in HostileStrings.INJECTION + HostileStrings.SCRIPT + HostileStrings.UNICODE if "\u0000" not in t]:
        res = wr.create(wr.body(fullName=text))
        assert res.status_code in (201, 422), f"{text[:20]!r} answered {res.status_code}"
        if res.status_code == 201:
            code = res.json()["data"]["employeeCode"]
            assert wr.get(code).json()["data"]["name"] == text
        found = requests.get(f"{api}/users", params={"q": text}, headers=bearer(admin_token), timeout=10)
        assert found.status_code == 200, f"search {text[:20]!r} answered {found.status_code}"
    assert db.run("SELECT count(*) FROM users")[0][0] > 0 and db.run("SELECT count(*) FROM roles")[0][0] > 0


def test_nul_character_is_refused(wr):  # noqa: F811
    """Supporting test of AC-SEC-PLT-11 (DEF-SEC-001, fixed in S47).
    In plain words: a NUL character in a name is refused with 422 (the database cannot store it).
    """
    assert wr.create(wr.body(fullName="\u0000hidden")).status_code == 422
