"""
@file           test_status_matrix.py
@module         API contract tests, user status matrix of the authentication paths (PA-13)
@description    The status matrix of the prevention action PA-13. In plain words: every authentication path is tried with a user in each of the four states (active, inactive, locked, must change the password) and the answer of each cell is written down, so a path that forgets a state is found by a test and not by a user. Paths: sign-in, the reset link check, the reset save.
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-30
@defect         DEF-LGN-004, DEF-LGN-005
@epic           EPIC-LGN-02
@story          US-LGN02-002
@subtask        ST-LGN02-002-BE-04
@lld            LLD-EPIC-LGN-02 v0.7 §6.8
@lld-file       docs/modules/LGN/lld/EPIC-LGN-02/LLD-EPIC-LGN-02-Passwords-v0.7.md
@status         built
"""
from datetime import datetime, timedelta, timezone

import pytest
import requests
from conftest import AUTH, TEST_PASSWORD, make_reset_token

STATES = ["ACTIVE", "INACTIVE", "LOCKED", "MUST_CHANGE"]

# state -> (sign-in status, sign-in code or next step, reset link check, reset save)
EXPECTED = {
    "ACTIVE": (200, "CHOOSE_WORK", 200, 200),
    "INACTIVE": (403, "ACCOUNT_INACTIVE", 410, 410),
    "LOCKED": (423, "ACCOUNT_LOCKED", 200, 200),
    "MUST_CHANGE": (200, "CHANGE_PASSWORD", 200, 200),
}


def _make(local_user, db, state: str) -> str:
    if state == "MUST_CHANGE":
        user_id, code = local_user(must_change=True)
    elif state == "LOCKED":
        user_id, code = local_user(status="LOCKED")
        until = datetime.now(timezone.utc) + timedelta(minutes=10)
        db.run("UPDATE users SET locked_until = :t, failed_attempts = 5 WHERE id = CAST(:u AS uuid)", t=until, u=user_id)
    else:
        user_id, code = local_user(status=state)
    return user_id, code


@pytest.mark.parametrize("state", STATES)
def test_sign_in_by_state(local_user, db, state):
    """The sign-in answer for each user state (the cell of the matrix)."""
    _, code = _make(local_user, db, state)
    status, what, _, _ = EXPECTED[state]
    res = requests.post(f"{AUTH}/sign-in", json={"employeeCode": code, "password": TEST_PASSWORD}, timeout=15)
    assert res.status_code == status, res.text
    body = res.json()
    assert (body["data"]["nextStep"] if status == 200 else body["error"]["code"]) == what, res.text


@pytest.mark.parametrize("state", STATES)
def test_reset_link_check_by_state(local_user, db, state):
    """The answer of the reset link check for each user state."""
    user_id, _ = _make(local_user, db, state)
    token = make_reset_token(db, user_id)
    assert requests.get(f"{AUTH}/password/reset/{token}", timeout=10).status_code == EXPECTED[state][2]


@pytest.mark.parametrize("state", STATES)
def test_reset_save_by_state(local_user, db, state):
    """The answer of the reset save for each user state, and the state after it (a locked user stays locked)."""
    user_id, _ = _make(local_user, db, state)
    token = make_reset_token(db, user_id)
    res = requests.post(f"{AUTH}/password/reset", json={"token": token, "newPassword": "Newpass1!"}, timeout=15)
    assert res.status_code == EXPECTED[state][3], res.text
    after = db.run("SELECT status::text FROM users WHERE id = CAST(:u AS uuid)", u=user_id)[0][0]
    assert after == ("LOCKED" if state == "LOCKED" else ("INACTIVE" if state == "INACTIVE" else "ACTIVE"))
