"""
@file           test_session_revocation.py
@module         API contract tests
@description    pytest case of US-LGN04-003 (the system ends every session of a user on deactivation). In plain words: when the Administrator deactivates a user, every open session of that user is refused at once and the refresh fails, one audit entry SESSION_FORCED for each session.
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-29

@epic           EPIC-LGN-04
@story          US-LGN04-003
@subtask        ST-LGN04-003-BE-03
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


def test_tc_lgn04_003_p01(api, db, admin_token, local_user, grant_role):
    """@tc TC-LGN04-003-P01
    @story US-LGN04-003
    @ac AC-US-LGN04-003-01
    @subtask ST-LGN04-003-BE-03
    In plain words: a user with two open sessions is deactivated by the Administrator; both sessions are refused with 401 SESSION_ENDED, both refresh cookies fail and two entries SESSION_FORCED are written.
    """
    user_id, code, token_a, cookie_a = a_session(local_user, grant_role, db)
    token_b, cookie_b = real_sign_in(code)
    assert me(api, token_a).status_code == 200 and me(api, token_b).status_code == 200
    done = requests.post(f"{api}/users/{code}/deactivate", json={"reason": "LEFT_COMPANY"}, headers=bearer(admin_token), timeout=10)
    assert done.status_code == 200, done.text
    for token in (token_a, token_b):
        res = me(api, token)
        assert res.status_code == 401 and res.json()["error"]["code"] == "SESSION_ENDED"
    assert refresh(cookie_a).status_code == 401 and refresh(cookie_b).status_code == 401
    assert reasons(db, code) == ["SESSION_FORCED", "SESSION_FORCED"]
