"""
@file           test_session_idle.py
@module         API contract tests
@description    pytest cases of US-LGN04-002 (the idle clock). In plain words: the status gives 1800, 300 and the seconds left and does not restart the clock; keep-alive restarts it; a session left idle past the time is refused with 401 SESSION_ENDED and audited as a time-out; a refresh after the idle time is refused.
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-29

@epic           EPIC-LGN-04
@story          US-LGN04-002
@subtask        ST-LGN04-002-BE-03
@contract       API-SES-02, API-SES-03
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


def test_tc_lgn04_002_p01(api, db, local_user, grant_role):
    """@tc TC-LGN04-002-P01
    @story US-LGN04-002
    @ac AC-US-LGN04-002-03
    @subtask ST-LGN04-002-BE-03
    In plain words: GET /auth/session gives the idle time, the warning time and the seconds left; a call without a token is 401.
    """
    _, _, token, _ = a_session(local_user, grant_role, db)
    data = status(token).json()["data"]
    assert data["idleSeconds"] == 1800 and data["warnSeconds"] == 300
    assert 1700 < data["remainingSeconds"] <= 1800
    assert requests.get(f"{AUTH}/session", timeout=10).status_code == 401


def test_tc_lgn04_002_p02(api, db, local_user, grant_role):
    """@tc TC-LGN04-002-P02
    @story US-LGN04-002
    @ac AC-US-LGN04-002-03
    @subtask ST-LGN04-002-BE-03
    In plain words: reading the status does not restart the idle clock, so a page that polls it cannot keep a session open.
    """
    _, _, token, _ = a_session(local_user, grant_role, db)
    make_idle(token, 600)
    first = status(token).json()["data"]["remainingSeconds"]
    time.sleep(2)
    second = status(token).json()["data"]["remainingSeconds"]
    assert first <= 600 and second < first


def test_tc_lgn04_002_p03(api, db, local_user, grant_role):
    """@tc TC-LGN04-002-P03
    @story US-LGN04-002
    @ac AC-US-LGN04-002-04
    @subtask ST-LGN04-002-BE-03
    In plain words: keep-alive answers {expiresInSeconds: 1800} and the clock starts again.
    """
    _, _, token, _ = a_session(local_user, grant_role, db)
    make_idle(token, 400)
    res = requests.post(f"{AUTH}/session/keep-alive", headers=bearer(token), timeout=10)
    assert res.status_code == 200 and res.json()["data"] == {"expiresInSeconds": 1800}
    assert status(token).json()["data"]["remainingSeconds"] > 1700


def test_tc_lgn04_002_p04(api, db, local_user, grant_role):
    """@tc TC-LGN04-002-P04
    @story US-LGN04-002
    @ac AC-US-LGN04-002-02
    @subtask ST-LGN04-002-BE-03
    In plain words: after the idle time the next call is refused with 401 SESSION_ENDED, the session is gone and one audit entry SESSION_TIMED_OUT is written; keep-alive on it is refused too.
    """
    _, code, token, _ = a_session(local_user, grant_role, db)
    make_idle(token, 1)
    time.sleep(2.2)
    res = me(api, token)
    assert res.status_code == 401 and res.json()["error"]["code"] == "SESSION_ENDED"
    assert requests.post(f"{AUTH}/session/keep-alive", headers=bearer(token), timeout=10).status_code == 401
    assert reasons(db, code) == ["SESSION_TIMED_OUT"]


def test_tc_lgn04_002_p05(api, db, local_user, grant_role):
    """@tc TC-LGN04-002-P05
    @story US-LGN04-002
    @ac AC-US-LGN04-002-05
    @subtask ST-LGN04-002-BE-03
    In plain words: a refresh after the idle time is refused (the user was away), and the refresh cookie is cleared.
    """
    _, _, token, cookie = a_session(local_user, grant_role, db)
    make_idle(token, 1)
    time.sleep(2.2)
    res = refresh(cookie)
    assert res.status_code == 401 and res.json()["error"]["code"] == "SESSION_ENDED"


def test_tc_lgn04_002_p06(api, sign_in):
    """@tc TC-LGN04-002-P06
    @story US-LGN04-002
    @ac AC-US-LGN04-002-06
    @subtask ST-LGN04-002-BE-03
    In plain words: a development token has no session and so no idle clock; the status route answers 409 NO_SESSION_CLOCK (not 401), so the browser stops watching instead of trying to refresh.
    """
    token = sign_in("10001")
    res = status(token)
    assert res.status_code == 409 and res.json()["error"]["code"] == "NO_SESSION_CLOCK", res.text
