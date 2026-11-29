"""
@file           test_security_access.py
@module         Security tests
@description    Security tests of story US-SEC01-001, access control. In plain words: a record of another company is never returned, a call that the role does not allow is refused whatever the screen shows, and a change of the permission matrix applies to the next request and is in the audit log.
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-29

@epic           EPIC-SEC-01
@story          US-SEC01-001
@subtask        ST-SEC01-001-BE-03
@lld            LLD-EPIC-SEC-01 v0.2 6
@lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.2.md
@status         built
"""

import uuid

import pytest
import requests
from conftest import bearer
from test_me_context import standard_role
from test_permission_matrix import mx  # noqa: F401  (fixture: matrix helpers as the Administrator)
from test_users_write import wr  # noqa: F401  (fixture: user write helpers as the Administrator)


def test_tc_sec01_001_s02(api, sign_in, made, local_user, grant_role, db):
    """@tc TC-SEC01-001-S02
    @story US-SEC01-001
    @ac AC-SEC-PLT-02
    @subtask ST-SEC01-001-BE-03
    In plain words: a viewer whose right is limited to the own company does not find a user who works only in another company (not by employee code, not in the list), still finds a colleague of the own company, and a made-up identifier finds nothing. (The Administrator sees every company by design: the right users.view has the scope ALL.)
    """
    viewer_role, _ = made.role({"users.view": "COMPANY"})
    _, viewer_code = made.user(viewer_role)
    other_id, other = local_user()
    grant_role(other_id, standard_role(db, "INITIATOR"), "IPLFB")
    mate_id, mate = local_user()
    grant_role(mate_id, standard_role(db, "INITIATOR"), "IPL")
    head = bearer(sign_in(viewer_code))
    assert requests.get(f"{api}/users/{mate}", headers=head, timeout=10).status_code == 200
    listed = requests.get(f"{api}/users", params={"q": other}, headers=head, timeout=10).json()["data"]["items"]
    assert [u["employeeCode"] for u in listed] == []
    for ghost in ("ZZ999", str(uuid.uuid4())):
        assert requests.get(f"{api}/users/{ghost}", headers=head, timeout=10).status_code == 404


def test_record_detail_company_scope(api, sign_in, made, local_user, grant_role, db):
    """Supporting test of AC-SEC-PLT-02 (DEF-SEC-002, fixed in S47).
    In plain words: a viewer limited to the own company asks for a user who works only in another company by employee code: the answer is 404, as the list already does.
    """
    viewer_role, _ = made.role({"users.view": "COMPANY"})
    _, viewer_code = made.user(viewer_role)
    other_id, other = local_user()
    grant_role(other_id, standard_role(db, "INITIATOR"), "IPLFB")
    assert requests.get(f"{api}/users/{other}", headers=bearer(sign_in(viewer_code)), timeout=10).status_code == 404


def test_by_code_routes_company_scope(api, sign_in, made, local_user, grant_role, db, wr):  # noqa: F811
    """Supporting test of AC-SEC-PLT-02 (DEF-SEC-002, fixed in S47).
    In plain words: a manager limited to the own company calls every route that takes an employee code (change, deactivate, unlock, reset password, one-time password) for a user who works only in another company: each answers 404 and nothing changes.
    """
    role_id, _ = made.role({"users.view": "COMPANY", "users.manage": "COMPANY"})
    _, manager_code = made.user(role_id)
    other_id, other = local_user()
    grant_role(other_id, standard_role(db, "INITIATOR"), "IPLFB")
    head = bearer(sign_in(manager_code))
    calls = [
        ("PUT", f"/users/{other}", wr.body(other)),
        ("POST", f"/users/{other}/deactivate", {"reason": "OTHER"}),
        ("POST", f"/users/{other}/unlock", {}),
        ("POST", f"/users/{other}/reset-password", {}),
        ("POST", f"/users/{other}/one-time-password", {}),
    ]
    for method, path, body in calls:
        res = requests.request(method, f"{api}{path}", json=body, headers=head, timeout=10)
        assert res.status_code == 404 and res.json()["error"]["code"] == "USER_NOT_FOUND", f"{method} {path} answered {res.status_code}: {res.text[:120]}"
    assert db.run("SELECT status::text FROM users WHERE id = CAST(:u AS uuid)", u=other_id)[0][0] == "ACTIVE"


def test_tc_sec01_001_s03(api, sign_in, made):
    """@tc TC-SEC01-001-S03
    @story US-SEC01-001
    @ac AC-SEC-PLT-03
    @subtask ST-SEC01-001-BE-04
    In plain words: a user who may only view users calls the actions the screen would hide (create, change, deactivate, unlock, change a role) and is refused each time with 403; a user with no right is refused even to view.
    """
    viewer_role, _ = made.role({"users.view": "COMPANY"})
    _, viewer_code = made.user(viewer_role)
    none_role, _ = made.role({})
    _, none_code = made.user(none_role)
    viewer, nobody = bearer(sign_in(viewer_code)), bearer(sign_in(none_code))
    assert requests.get(f"{api}/users", headers=viewer, timeout=10).status_code == 200
    assert requests.get(f"{api}/users", headers=nobody, timeout=10).status_code == 403
    hidden = [
        ("POST", "/users", {}),
        ("PUT", "/users/ZZ999", {}),
        ("POST", "/users/ZZ999/deactivate", {"reason": "OTHER"}),
        ("POST", "/users/ZZ999/unlock", {}),
        ("POST", "/users/ZZ999/reset-password", {}),
        ("POST", "/roles", {}),
    ]
    for method, path, body in hidden:
        res = requests.request(method, f"{api}{path}", json=body, headers=viewer, timeout=10)
        assert res.status_code == 403 and res.json()["error"]["code"] == "FORBIDDEN", f"{method} {path} answered {res.status_code}"


def test_tc_sec01_001_s04(api, sign_in, made, mx, db):  # noqa: F811
    """@tc TC-SEC01-001-S04
    @story US-SEC01-001
    @ac AC-SEC-PLT-05
    @subtask ST-SEC01-001-BE-05
    In plain words: the Administrator takes a right away from a role; the next request of a user who holds that role is refused, and the change is in the audit log with its reason.
    """
    role_id, _ = made.role({"users.view": "COMPANY"})
    _, code = made.user(role_id)
    token = sign_in(code)
    assert requests.get(f"{api}/users", headers=bearer(token), timeout=10).status_code == 200
    done = mx.save([{"roleId": role_id, "permissionKey": "users.view", "allowed": False, "scope": None}])
    assert done.status_code == 200, done.text
    assert requests.get(f"{api}/users", headers=bearer(token), timeout=10).status_code == 403
    audit_id = done.json()["data"]["auditId"]
    row = db.run("SELECT reason FROM audit_log WHERE id = CAST(:i AS uuid)", i=audit_id)
    assert row and mx.reason in row[0][0]
