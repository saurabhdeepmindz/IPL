"""
@file           test_security_passwords.py
@module         Security tests
@description    Security tests of story US-SEC01-004, lock-out, passwords and hashing. In plain words: five wrong passwords lock the account and the IT team unlocks it; weak and reused passwords are refused and a reset link works once and for 30 minutes; passwords, reset links and refresh values are stored only as hashes.
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-29

@epic           EPIC-SEC-01
@story          US-SEC01-004
@subtask        ST-SEC01-004-BE-01
@lld            LLD-EPIC-SEC-01 v0.2 6
@lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.2.md
@status         built
"""

import re
import subprocess

import requests
from conftest import AUTH, TEST_PASSWORD, bearer, make_reset_token
from test_me_context import real_sign_in, user_with


def sign_in(code: str, password: str) -> requests.Response:
    return requests.post(f"{AUTH}/sign-in", json={"employeeCode": code, "password": password}, timeout=15)


def reset(token: str, password: str) -> requests.Response:
    return requests.post(f"{AUTH}/password/reset", json={"token": token, "newPassword": password}, timeout=15)


def test_tc_sec01_004_s01(api, admin_token, local_user, grant_role, db):
    """@tc TC-SEC01-004-S01
    @story US-SEC01-004
    @ac AC-SEC-PLT-27
    @subtask ST-SEC01-004-BE-01
    In plain words: four wrong passwords give 401, the fifth gives 423 ACCOUNT_LOCKED, the right password is refused while locked, and after the Administrator unlocks the user the right password works.
    """
    _, code = user_with(local_user, grant_role, db, {"IPL": ["INITIATOR"]})
    for _ in range(4):
        assert sign_in(code, "wrong-password").status_code == 401
    last = sign_in(code, "wrong-password")
    assert last.status_code == 423 and last.json()["error"]["code"] == "ACCOUNT_LOCKED"
    assert sign_in(code, TEST_PASSWORD).status_code == 423
    assert requests.post(f"{api}/users/{code}/unlock", headers=bearer(admin_token), timeout=10).status_code == 200
    assert sign_in(code, TEST_PASSWORD).status_code == 200


def test_tc_sec01_004_s02(local_user, db):
    """@tc TC-SEC01-004-S02
    @story US-SEC01-004
    @ac AC-SEC-PLT-28
    @subtask ST-SEC01-004-BE-02
    In plain words: a weak password is refused with every rule it breaks; a good one is saved and the link is then used up (410); the same password is refused the next time (history); a link older than 30 minutes is refused.
    """
    user_id, code = local_user()
    token = make_reset_token(db, user_id)
    weak = reset(token, "abc")
    assert weak.status_code == 422 and weak.json()["error"]["code"] == "PASSWORD_POLICY" and len(weak.json()["error"]["fields"]) == 4
    assert reset(token, "Newpass1!").status_code == 200
    assert reset(token, "Another1!").status_code == 410
    again = reset(make_reset_token(db, user_id), "Newpass1!")
    assert again.status_code == 422 and again.json()["error"]["code"] == "PASSWORD_REUSED"
    assert reset(make_reset_token(db, user_id, age_minutes=31), "Third-pass1!").status_code == 410


def test_tc_sec01_004_s03(local_user, db):
    """@tc TC-SEC01-004-S03
    @story US-SEC01-004
    @ac AC-SEC-PLT-08
    @subtask ST-SEC01-004-BE-03
    In plain words: the password is stored as a bcrypt hash, the reset link as a hash that is not the link, and the refresh value is not in Redis at all (only its hash).
    """
    user_id, code = local_user()
    assert db.run("SELECT password_hash FROM users WHERE id = CAST(:u AS uuid)", u=user_id)[0][0].startswith("$2")
    link = make_reset_token(db, user_id)
    stored = db.run("SELECT token_hash FROM password_reset_tokens WHERE user_id = CAST(:u AS uuid)", u=user_id)
    assert stored and all(row[0] != link and link not in row[0] for row in stored)
    _, cookie = real_sign_in(code)
    dump = subprocess.run("docker exec backend-redis-1 sh -c \"redis-cli --scan --pattern 'ams:*' | while read k; do echo \\\"$k\\\"; redis-cli get \\\"$k\\\"; done\"", shell=True, capture_output=True, text=True, timeout=60).stdout
    assert "refresh:" in dump and cookie not in dump
    assert not [h for (h,) in db.run("SELECT hash FROM one_time_passwords") if not h.startswith("$2")]
