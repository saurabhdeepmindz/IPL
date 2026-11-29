"""
@file           test_sign_out.py
@module         API contract tests
@description    pytest cases of US-LGN04-001 (the system ends a session when the user signs out). In plain words: POST /auth/sign-out ends the session on the server: the old access token, the refresh cookie and the session routes are refused afterwards; it works with the refresh cookie alone; it can be repeated; and it writes one audit entry.
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-29

@epic           EPIC-LGN-04
@story          US-LGN04-001
@subtask        ST-LGN04-001-BE-03
@contract       API-SES-01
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


def sign_out(token: str | None, cookie: str | None) -> requests.Response:
    headers = bearer(token) if token else {}
    if cookie:
        headers["Cookie"] = f"ams_refresh={cookie}"
    return requests.post(f"{AUTH}/sign-out", headers=headers, timeout=10)


def test_tc_lgn04_001_p01(api, db, local_user, grant_role):
    """@tc TC-LGN04-001-P01
    @story US-LGN04-001
    @ac AC-US-LGN04-001-01, AC-US-LGN04-001-02
    @subtask ST-LGN04-001-BE-03
    In plain words: after sign-out the old access token, the refresh cookie and the session routes are refused with 401 SESSION_ENDED, a second sign-out is not an error, and one audit entry SESSION_SIGNED_OUT is written.
    """
    _, code, token, cookie = a_session(local_user, grant_role, db)
    assert me(api, token).status_code == 200
    out = sign_out(token, cookie)
    assert out.status_code == 204 and out.text == ""
    assert "ams_refresh=;" in out.headers["set-cookie"].replace(" ", "") or "Max-Age=0" in out.headers["set-cookie"] or "Expires=Thu, 01 Jan 1970" in out.headers["set-cookie"]
    for res in (me(api, token), status(token), refresh(cookie)):
        assert res.status_code == 401 and res.json()["error"]["code"] in ("SESSION_ENDED", "UNAUTHENTICATED"), res.text
    assert me(api, token).json()["error"]["code"] == "SESSION_ENDED"
    assert sign_out(token, cookie).status_code == 204
    assert reasons(db, code) == ["SESSION_SIGNED_OUT"]


def test_tc_lgn04_001_p02(api, db, local_user, grant_role):
    """@tc TC-LGN04-001-P02
    @story US-LGN04-001
    @ac AC-US-LGN04-001-03
    @subtask ST-LGN04-001-BE-03
    In plain words: sign-out works with the refresh cookie alone (the access token has run out or is missing); a call with nothing at all is still a 204 and changes nothing.
    """
    _, code, token, cookie = a_session(local_user, grant_role, db)
    assert sign_out(None, None).status_code == 204
    assert me(api, token).status_code == 200
    assert sign_out(None, cookie).status_code == 204
    assert me(api, token).status_code == 401
    assert refresh(cookie).status_code == 401
