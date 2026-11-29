"""
@file           test_it_adm_ses.py
@module         API contract tests
@description    pytest cases of US-LGN04-007 (IT-ADM-SES: the Administrator module and the session end together). In plain words: a user the Administrator deactivates is cut off at once and cannot sign in again; a user whose session timed out signs in again and gets a working session.
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-29

@epic           EPIC-LGN-04
@story          US-LGN04-007
@subtask        ST-LGN04-007-IN-01
@lld            LLD-EPIC-LGN-04 v0.2 6.0
@lld-file       docs/modules/LGN/lld/EPIC-LGN-04/LLD-EPIC-LGN-04-Session-v0.2.md
@status         built
"""
import os

import base64
import json
import subprocess
import time

import requests
from conftest import AUTH, bearer
from test_me_context import real_sign_in, user_with

REDIS = os.environ.get("E2E_REDIS_EXEC", "docker exec backend-redis-1 redis-cli")
PREFIX = os.environ.get("REDIS_PREFIX", "ams")


def sid_of(token: str) -> str:
    """The session id inside an access token (the payload is not secret to the holder)."""
    part = token.split(".")[1]
    return json.loads(base64.urlsafe_b64decode(part + "=" * (-len(part) % 4)))["sid"]


def redis(*args: str) -> str:
    return subprocess.run(f"{REDIS} " + " ".join(args), shell=True, capture_output=True, text=True, timeout=20).stdout.strip()


def make_idle(token: str, seconds: int) -> None:
    """Shortens the idle clock of the session of a token to `seconds` (a test cannot wait 30 minutes)."""
    assert redis("EXPIRE", f"{PREFIX}:idle:{sid_of(token)}", str(seconds)) == "1"


def me(api: str, token: str) -> requests.Response:
    return requests.get(f"{api}/me", headers=bearer(token), timeout=10)


def refresh(cookie: str) -> requests.Response:
    return requests.post(f"{AUTH}/refresh", headers={"Cookie": f"ams_refresh={cookie}"}, timeout=10)


def status(token: str) -> requests.Response:
    return requests.get(f"{AUTH}/session", headers=bearer(token), timeout=10)


def reasons(db, code: str) -> list[str]:
    return [r[0] for r in db.run("SELECT reason FROM audit_log WHERE entity = 'Session' AND entity_key = :c ORDER BY created_at", c=code)]


def a_session(local_user, grant_role, db):
    """A user holding the Initiator role in IPL who has signed in. Returns (user id, code, access token, refresh cookie)."""
    user_id, code = user_with(local_user, grant_role, db, {"IPL": ["INITIATOR"]})
    token, cookie = real_sign_in(code)
    return user_id, code, token, cookie


def test_tc_lgn04_007_p01(api, db, admin_token, local_user, grant_role):
    """@tc TC-LGN04-007-P01
    @story US-LGN04-007
    @ac AC-US-LGN04-007-01
    @subtask ST-LGN04-007-IN-01
    In plain words: IT-ADM-SES: the Administrator deactivates a signed-in user; the user's next call and refresh are refused and a new sign-in is refused too.
    """
    _, code, token, cookie = a_session(local_user, grant_role, db)
    assert me(api, token).status_code == 200
    assert requests.post(f"{api}/users/{code}/deactivate", json={"reason": "LEFT_COMPANY"}, headers=bearer(admin_token), timeout=10).status_code == 200
    assert me(api, token).json()["error"]["code"] == "SESSION_ENDED"
    assert refresh(cookie).status_code == 401
    again = requests.post(f"{AUTH}/sign-in", json={"employeeCode": code, "password": "Test@12345"}, timeout=15)
    assert again.status_code == 403 and again.json()["error"]["code"] == "ACCOUNT_INACTIVE", again.text


def test_tc_lgn04_007_p02(api, db, local_user, grant_role):
    """@tc TC-LGN04-007-P02
    @story US-LGN04-007
    @ac AC-US-LGN04-007-02
    @subtask ST-LGN04-007-IN-01
    In plain words: a session that timed out is over, but the user signs in again with the same password and the new session works.
    """
    _, code, token, _ = a_session(local_user, grant_role, db)
    make_idle(token, 1)
    time.sleep(2.2)
    assert me(api, token).status_code == 401
    fresh, _ = real_sign_in(code)
    assert me(api, fresh).status_code == 200
