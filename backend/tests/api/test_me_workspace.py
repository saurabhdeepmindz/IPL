"""
@file           test_me_workspace.py
@module         API contract tests
@description    pytest cases of US-LGN05-001 (a user with several roles switches the workspace and AMS remembers the last one). In plain words: PUT /me/workspace switches to a role held in the company, refuses a role not held and a call with no company chosen, writes one audit entry for each switch, remembers the last workspace for each user and company, and GET /me lists the workspaces.
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-29

@epic           EPIC-LGN-05
@story          US-LGN05-001
@subtask        ST-LGN05-001-BE-03
@contract       API-ME-03
@lld            LLD-EPIC-LGN-05 v0.1 6
@lld-file       docs/modules/LGN/lld/EPIC-LGN-05/LLD-EPIC-LGN-05-Workspace-switcher-v0.1.md
@status         built
"""
import requests
from conftest import AUTH, bearer
from test_me_context import choose, real_sign_in, standard_role, user_with


def switch(api: str, token: str, role: str) -> requests.Response:
    return requests.put(f"{api}/me/workspace", json={"roleCode": role}, headers=bearer(token), timeout=10)


def me(api: str, token: str) -> dict:
    return requests.get(f"{api}/me", headers=bearer(token), timeout=10).json()["data"]


def chosen(api, db, local_user, grant_role, roles):
    """A user holding the roles in IPL who has chosen the company. Returns (user id, code, token, refresh cookie)."""
    user_id, code = user_with(local_user, grant_role, db, {"IPL": roles})
    token, cookie = real_sign_in(code)
    res = choose(api, token, "IPL")
    assert res.status_code == 200, res.text
    return user_id, code, res.json()["data"]["accessToken"], cookie


def test_tc_lgn05_001_p01(api, db, local_user, grant_role):
    """@tc TC-LGN05-001-P01
    @story US-LGN05-001
    @ac AC-US-LGN05-001-01
    @subtask ST-LGN05-001-BE-03
    In plain words: a user with two roles switches to the other role; the answer gives its page and a new token, and GET /me with the new token shows the workspace.
    """
    user_id, code, token, _ = chosen(api, db, local_user, grant_role, ["INITIATOR", "PROCESSOR"])
    try:
        assert me(api, token)["context"]["workspace"] == "PROCESSOR"
        res = switch(api, token, "INITIATOR")
        assert res.status_code == 200, res.text
        data = res.json()["data"]
        assert data["workspace"] == {"role": "INITIATOR", "route": "/landing/initiator"}
        assert data["accessToken"].count(".") == 2 and data["expiresIn"] == 900
        assert me(api, data["accessToken"])["context"]["workspace"] == "INITIATOR"
    finally:
        db.run("DELETE FROM user_workspaces WHERE user_id = CAST(:u AS uuid)", u=user_id)


def test_tc_lgn05_001_p02(api, db, local_user, grant_role):
    """@tc TC-LGN05-001-P02
    @story US-LGN05-001
    @ac AC-US-LGN05-001-02
    @subtask ST-LGN05-001-BE-03
    In plain words: a role the user does not hold in the company is refused with 403 WORKSPACE_NOT_ALLOWED; nothing is stored and nothing is audited.
    """
    user_id, code, token, _ = chosen(api, db, local_user, grant_role, ["INITIATOR", "PROCESSOR"])
    res = switch(api, token, "ADMINISTRATOR")
    assert res.status_code == 403 and res.json()["error"]["code"] == "WORKSPACE_NOT_ALLOWED", res.text
    assert db.run("SELECT 1 FROM user_workspaces WHERE user_id = CAST(:u AS uuid)", u=user_id) == []
    assert db.run("SELECT 1 FROM audit_log WHERE entity = 'SessionWorkspace' AND entity_key = :c", c=code) == []


def test_tc_lgn05_001_p03(api, db, local_user, grant_role):
    """@tc TC-LGN05-001-P03
    @story US-LGN05-001
    @ac AC-US-LGN05-001-03
    @subtask ST-LGN05-001-BE-03
    In plain words: a user who has not chosen a company and year cannot switch: 409 NO_CONTEXT. A body without a role is refused with 422.
    """
    _, code = user_with(local_user, grant_role, db, {"IPL": ["INITIATOR", "PROCESSOR"]})
    token, _ = real_sign_in(code)
    res = switch(api, token, "INITIATOR")
    assert res.status_code == 409 and res.json()["error"]["code"] == "NO_CONTEXT", res.text
    bad = requests.put(f"{api}/me/workspace", json={}, headers=bearer(token), timeout=10)
    assert bad.status_code in (400, 422), bad.text


def test_tc_lgn05_001_p04(api, db, local_user, grant_role):
    """@tc TC-LGN05-001-P04
    @story US-LGN05-001
    @ac AC-US-LGN05-001-04
    @subtask ST-LGN05-001-BE-03
    In plain words: every switch writes one audit entry WORKSPACE_SWITCHED with the role before and after.
    """
    user_id, code, token, _ = chosen(api, db, local_user, grant_role, ["INITIATOR", "PROCESSOR"])
    try:
        first = switch(api, token, "INITIATOR").json()["data"]["accessToken"]
        assert switch(api, first, "PROCESSOR").status_code == 200
        rows = db.run("SELECT before::text, after::text, reason FROM audit_log WHERE entity = 'SessionWorkspace' AND entity_key = :c ORDER BY created_at", c=code)
        assert len(rows) == 2 and all(r[2] == "WORKSPACE_SWITCHED" for r in rows)
        assert "PROCESSOR" in rows[0][0] and "INITIATOR" in rows[0][1]
        assert "INITIATOR" in rows[1][0] and "PROCESSOR" in rows[1][1]
    finally:
        db.run("DELETE FROM user_workspaces WHERE user_id = CAST(:u AS uuid)", u=user_id)


def test_tc_lgn05_001_p05(api, db, local_user, grant_role):
    """@tc TC-LGN05-001-P05
    @story US-LGN05-001
    @ac AC-US-LGN05-001-05
    @subtask ST-LGN05-001-BE-03
    In plain words: the last workspace is remembered for the user and company: after signing in again and choosing the company, AMS opens it; GET /me shows it as the last workspace.
    """
    user_id, code, token, _ = chosen(api, db, local_user, grant_role, ["INITIATOR", "PROCESSOR"])
    try:
        assert switch(api, token, "INITIATOR").status_code == 200
        again, _ = real_sign_in(code)
        res = choose(api, again, "IPL")
        assert res.status_code == 200, res.text
        data = res.json()["data"]
        assert data["landing"] == {"role": "INITIATOR", "route": "/landing/initiator"} and data["workspace"] == "INITIATOR"
        company = me(api, data["accessToken"])["companies"][0]
        assert company["lastWorkspace"] == "INITIATOR"
        assert company["landing"]["role"] == "INITIATOR"
    finally:
        db.run("DELETE FROM user_workspaces WHERE user_id = CAST(:u AS uuid)", u=user_id)


def test_tc_lgn05_001_p06(api, db, local_user, grant_role):
    """@tc TC-LGN05-001-P06
    @story US-LGN05-001
    @ac AC-US-LGN05-001-06
    @subtask ST-LGN05-001-BE-03
    In plain words: if the stored role is no longer held, the first workspace of the landing order opens and GET /me shows no last workspace.
    """
    user_id, code = user_with(local_user, grant_role, db, {"IPL": ["INITIATOR", "PROCESSOR"]})
    db.run("INSERT INTO user_workspaces (id, user_id, company_code, role_code, updated_at) VALUES (gen_random_uuid(), CAST(:u AS uuid), 'IPL', 'FINANCE', now())", u=user_id)
    try:
        token, _ = real_sign_in(code)
        res = choose(api, token, "IPL")
        assert res.status_code == 200, res.text
        assert res.json()["data"]["landing"]["role"] == "PROCESSOR"
        assert me(api, res.json()["data"]["accessToken"])["companies"][0]["lastWorkspace"] is None
    finally:
        db.run("DELETE FROM user_workspaces WHERE user_id = CAST(:u AS uuid)", u=user_id)


def test_tc_lgn05_001_p07(api, db, local_user, grant_role):
    """@tc TC-LGN05-001-P07
    @story US-LGN05-001
    @ac AC-US-LGN05-001-07
    @subtask ST-LGN05-001-BE-03
    In plain words: GET /me lists the workspaces of each company in landing order with their pages; a user with one role gets a list of one.
    """
    _, _, token, _ = chosen(api, db, local_user, grant_role, ["PROCESSOR", "ADMINISTRATOR", "INITIATOR"])
    items = me(api, token)["companies"][0]["workspaces"]
    assert [i["code"] for i in items] == ["ADMINISTRATOR", "INITIATOR", "PROCESSOR"]
    assert items[0]["route"] == "/dashboard" and items[1]["route"] == "/landing/initiator" and items[0]["name"]
    _, _, one, _ = chosen(api, db, local_user, grant_role, ["AUDITOR"])
    assert [i["code"] for i in me(api, one)["companies"][0]["workspaces"]] == ["AUDITOR"]


def test_tc_lgn05_001_p08(api, db, local_user, grant_role):
    """@tc TC-LGN05-001-P08
    @story US-LGN05-001
    @ac AC-US-LGN05-001-08
    @subtask ST-LGN05-001-BE-03
    In plain words: the workspace is kept when the access token is renewed, and a switch does not take rights away (checks stay by all roles of the company).
    """
    user_id, code, token, cookie = chosen(api, db, local_user, grant_role, ["ADMINISTRATOR", "INITIATOR"])
    try:
        switched = switch(api, token, "INITIATOR").json()["data"]["accessToken"]
        assert requests.get(f"{api}/masters/departments", headers=bearer(switched), timeout=10).status_code == 200
        renewed = requests.post(f"{AUTH}/refresh", headers={"Cookie": f"ams_refresh={cookie}"}, timeout=15)
        assert renewed.status_code == 200, renewed.text
        assert me(api, renewed.json()["data"]["accessToken"])["context"]["workspace"] == "INITIATOR"
    finally:
        db.run("DELETE FROM user_workspaces WHERE user_id = CAST(:u AS uuid)", u=user_id)
