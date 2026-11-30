"""
@file           test_login_gaps.py
@module         API contract tests, gaps of the second test-case review (Login)
@description    Tests for the Login cases that the review of 30 Nov 2026 found without a test. In plain words: an SSO user cannot sign in with a password and the attempt counts; a late answer after the user cancelled at the provider is ignored; a locked user can still reset the password and stays locked; an inactive user is refused with the same 410; the temporary password is not stored in the password history; a user who gets a role while on the no-access page is let in.
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-30

@epic           EPIC-LGN-01
@story          US-LGN01-001
@subtask        ST-LGN01-001-BE-04
@lld            LLD-EPIC-LGN-01 v0.6 §6.1
@lld-file       docs/modules/LGN/lld/EPIC-LGN-01/LLD-EPIC-LGN-01-Sign-in-v0.6.md
@status         built
"""
from datetime import datetime, timedelta, timezone

import pytest
import requests
from conftest import AUTH, TEST_PASSWORD, bearer, make_reset_token
from test_auth_sso import callback, start
from test_password_temporary import change, sign_in


def _reset(token: str, password: str):
    return requests.post(f"{AUTH}/password/reset", json={"token": token, "newPassword": password}, timeout=15)


def test_sso_user_cannot_sign_in_with_a_password(local_user, db):
    """
    @tc TC-LGN01-001-E02
    @story US-LGN01-001
    @ac AC-US-LGN01-001-01
    @subtask ST-LGN01-001-BE-04
    In plain words: a user whose sign-in type is SSO has no local password: the answer is the same 401 INVALID_CREDENTIALS as for a wrong password, and the attempt counts.
    """
    user_id, code = local_user()
    db.run("UPDATE users SET auth_type = 'SSO', password_hash = NULL WHERE id = CAST(:u AS uuid)", u=user_id)
    res = sign_in(code, TEST_PASSWORD)
    assert res.status_code == 401 and res.json()["error"]["code"] == "INVALID_CREDENTIALS", res.text
    assert db.run("SELECT failed_attempts FROM users WHERE id = CAST(:u AS uuid)", u=user_id)[0][0] == 1


def test_late_answer_after_cancel_is_ignored(auth_api, local_user):
    """
    @tc TC-LGN01-002-E04
    @story US-LGN01-002
    @ac AC-US-LGN01-002-03
    @subtask ST-LGN01-002-BE-04
    In plain words: a user stops at the provider (cancelled); when an answer with the same state arrives afterwards it starts no session, because the state is used up.
    """
    _, code = local_user()
    location = start(auth_api)
    first = callback(auth_api, location, "cancel")
    assert first.status_code == 302 and "cancel" in first.headers["location"]
    late = callback(auth_api, location, f"ok-{code}")
    assert "ams_refresh" not in late.headers.get("set-cookie", ""), late.headers
    assert "choose-work" not in late.headers.get("location", "")


@pytest.mark.xfail(strict=True, reason="DEF-LGN-005: a reset clears the lock")
def test_locked_user_can_still_reset_the_password_and_stays_locked(local_user, db):
    """
    @tc TC-LGN02-001-E04
    @story US-LGN02-001
    @ac AC-US-LGN02-001-01
    @subtask ST-LGN02-001-BE-04
    In plain words: a locked user asks for a reset link and sets a new password; the account stays locked until the lock ends or the Administrator unlocks it (OP-P7).
    """
    user_id, code = local_user(status="LOCKED")
    until = datetime.now(timezone.utc) + timedelta(minutes=10)
    db.run("UPDATE users SET locked_until = :t, failed_attempts = 5 WHERE id = CAST(:u AS uuid)", t=until, u=user_id)
    token = make_reset_token(db, user_id)
    done = _reset(token, "Newpass1!")
    assert done.status_code == 200, done.text
    row = db.run("SELECT status::text, locked_until FROM users WHERE id = CAST(:u AS uuid)", u=user_id)[0]
    assert row[0] == "LOCKED" and row[1] is not None


@pytest.mark.xfail(strict=True, reason="DEF-LGN-004: a reset works for an inactive user")
def test_inactive_user_gets_the_same_410(local_user, db):
    """
    @tc TC-LGN02-002-E03
    @story US-LGN02-002
    @ac AC-US-LGN02-002-01
    @subtask ST-LGN02-002-BE-04
    In plain words: a deactivated user with a reset link is refused with the same 410 as an old or unknown link.
    """
    user_id, _ = local_user(status="INACTIVE")
    token = make_reset_token(db, user_id)
    assert _reset(token, "Newpass1!").status_code == 410
    assert requests.get(f"{AUTH}/password/reset/{token}", timeout=10).status_code == 410


def test_temporary_password_is_not_in_the_history(local_user, db):
    """
    @tc TC-LGN02-003-E01
    @story US-LGN02-003
    @ac AC-US-LGN02-003-01
    @subtask ST-LGN02-003-BE-04
    In plain words: a user who must change a temporary password has no password history; after the change the history holds the new password only (the temporary one is never stored there).
    """
    user_id, code = local_user(must_change=True)
    assert db.run("SELECT count(*) FROM password_history WHERE user_id = CAST(:u AS uuid)", u=user_id)[0][0] == 0
    token = sign_in(code).json()["data"]["accessToken"]
    assert change(token, TEST_PASSWORD, "Newpass1!").status_code == 200
    assert db.run("SELECT count(*) FROM password_history WHERE user_id = CAST(:u AS uuid)", u=user_id)[0][0] == 1


def test_first_password_is_not_checked_against_a_history(local_user, db):
    """
    @tc TC-LGN02-003-E02
    @story US-LGN02-003
    @ac AC-US-LGN02-003-01
    @subtask ST-LGN02-003-BE-04
    In plain words: the first password after the temporary one is accepted whatever it is (there is no history to compare with), except that it must differ from the temporary one and follow the policy.
    """
    _, code = local_user(must_change=True)
    token = sign_in(code).json()["data"]["accessToken"]
    assert change(token, TEST_PASSWORD, TEST_PASSWORD).status_code == 422
    assert change(token, TEST_PASSWORD, "Firstpass1!").status_code == 200


def test_user_who_gets_access_while_on_the_no_access_page_is_let_in(local_user, db, api):
    """
    @tc TC-LGN03-004-E03
    @story US-LGN03-004
    @ac AC-US-LGN03-004-01
    @subtask ST-LGN03-004-BE-02
    In plain words: a signed-in user with no company role sees an empty list of companies; after the Administrator gives a role, the next call to /me lists the company (the page opens again and lets the user in).
    """
    user_id, code = local_user()
    token = sign_in(code).json()["data"]["accessToken"]
    before = requests.get(f"{api}/me", headers=bearer(token), timeout=10)
    assert before.status_code == 200 and before.json()["data"]["companies"] == [], before.text
    role = str(db.run("SELECT id FROM roles WHERE code = 'INITIATOR'")[0][0])
    db.run(
        "INSERT INTO user_company_roles (id, user_id, role_id, company_code, valid_from, assigned_by) VALUES (gen_random_uuid(), CAST(:u AS uuid), CAST(:r AS uuid), 'IPL', current_date - 1, '10001')",
        u=user_id, r=role,
    )
    after = requests.get(f"{api}/me", headers=bearer(token), timeout=10)
    try:
        assert [c["code"] for c in after.json()["data"]["companies"]] == ["IPL"], after.text
    finally:
        db.run("DELETE FROM user_company_roles WHERE user_id = CAST(:u AS uuid)", u=user_id)


def test_policy_failure_keeps_the_link_valid(local_user, db):
    """
    @tc TC-LGN02-002-E02
    @story US-LGN02-002
    @ac AC-US-LGN02-002-01
    @subtask ST-LGN02-002-BE-04
    In plain words: a new password that breaks the policy is refused with 422 and the rules that failed; the link is not used up, so the same link works with a good password.
    """
    user_id, _ = local_user()
    token = make_reset_token(db, user_id)
    bad = _reset(token, "short")
    assert bad.status_code == 422, bad.text
    assert requests.get(f"{AUTH}/password/reset/{token}", timeout=10).status_code == 200
    assert _reset(token, "Newpass1!").status_code == 200
