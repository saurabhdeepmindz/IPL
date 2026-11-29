"""
@file          test_security_rollback.py
@module        Security tests, failed actions

@description
Rollback tests. In plain words: a multi-step action that fails half way leaves nothing behind.

@author        Deepmindz AMS team
@version       0.1.0
@since         2026-11-29

@story         US-SEC01-013
@subtask       ST-SEC01-013-BE-02, ST-SEC01-013-BE-05
@lld           LLD-EPIC-SEC-01 v0.10 §6.16
@lld-file      docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
@pseudo-source docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/tests/api/test_security_rollback.py
@lld-synced    v0.10
@status        built
"""

from contextlib import contextmanager

import uuid

from test_permission_matrix import mx  # noqa: F401  (fixture)
from test_role_assignment import ra  # noqa: F401  (fixture)
from test_roles import roles_api  # noqa: F401  (fixture)
from test_users_lifecycle import lf  # noqa: F401  (fixture)
from test_users_write import wr  # noqa: F401  (fixture)


@contextmanager
def failing_audit(db, *keys: str):
    """Makes every audit row that mentions one of the keys fail to insert (test database only), so the LAST step of an action fails."""
    db.run("CREATE TABLE IF NOT EXISTS zz_sec_fail_keys (k text PRIMARY KEY)")
    db.run(
        "CREATE OR REPLACE FUNCTION zz_sec_fail_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN "
        "IF EXISTS (SELECT 1 FROM zz_sec_fail_keys WHERE k = NEW.entity_key OR NEW.reason LIKE '%' || k || '%' OR NEW.after::text LIKE '%' || k || '%' OR NEW.before::text LIKE '%' || k || '%') "
        "THEN RAISE EXCEPTION 'forced audit failure'; END IF; RETURN NEW; END $$"
    )
    db.run("CREATE TRIGGER zz_sec_fail_audit_trg BEFORE INSERT ON audit_log FOR EACH ROW EXECUTE FUNCTION zz_sec_fail_audit()")
    for key in keys:
        db.run("INSERT INTO zz_sec_fail_keys (k) VALUES (:k)", k=key)
    try:
        yield
    finally:
        db.run("DROP TRIGGER IF EXISTS zz_sec_fail_audit_trg ON audit_log")
        db.run("DROP FUNCTION IF EXISTS zz_sec_fail_audit()")
        db.run("DROP TABLE IF EXISTS zz_sec_fail_keys")




class TestRollback:
    """TestRollback.

    In plain words: SC-A04-06: a failed multi-step action leaves nothing half done. The last step (the audit entry) is made to fail; the earlier writes of the same action must be undone.

    Actions covered: create, change and deactivate a user; create and change a role; assign users to a role; save the permission matrix. Not covered, with the reason: bulk import (saves each good row in its own transaction by design, decision of EPIC-ADM-01) and password reset (one transaction in `password-reset-token`).

    @rtm
      epics: EPIC-SEC-01
      stories: US-SEC01-013
      workflows: none (platform)
    @owasp A04 AC-SEC-PLT-46  (SC-A04-06)
    """

    def test_failed_step_undoes_earlier_writes(self, db, wr, lf, roles_api, ra, mx, made):  # noqa: F811
        """@tc TC-SEC01-013-S02 @story US-SEC01-013 @ac AC-US-SEC01-013-02 @subtask ST-SEC01-013-BE-02
        @owasp A04 AC-SEC-PLT-46  (SC-A04-06)
        In plain words: with the audit step failing, each action of the list leaves the data exactly as it was; the result names every action that does not.
        """
        problems: list[str] = []
        # 1. create
        code = wr.code()
        with failing_audit(db, code):
            res = wr.create(wr.body(code))
        if res.status_code < 400:
            problems.append(f"create answered {res.status_code} although its audit step failed")
        if db.run("SELECT 1 FROM users WHERE employee_code = :c", c=code):
            problems.append("create: the user stays saved after its audit step failed")
        # 2. change
        keep = wr.code()
        assert wr.create(wr.body(keep)).status_code == 201
        before = db.run("SELECT full_name FROM users WHERE employee_code = :c", c=keep)[0][0]
        with failing_audit(db, keep):
            res = wr.put(keep, wr.body(keep, fullName=f"Changed {keep}"))
        if res.status_code < 400:
            problems.append(f"change answered {res.status_code} although its audit step failed")
        if db.run("SELECT full_name FROM users WHERE employee_code = :c", c=keep)[0][0] != before:
            problems.append("change: the new name stays saved after its audit step failed")
        # 3. deactivate
        other, uid = lf.mk()
        with failing_audit(db, other, uid):
            res = lf.post(other, "deactivate", json={"reason": "LEFT_COMPANY", "note": "rollback test"})
        if res.status_code < 400:
            problems.append(f"deactivate answered {res.status_code} although its audit step failed")
        if db.run("SELECT status FROM users WHERE id = CAST(:u AS uuid)", u=uid)[0][0] != "ACTIVE":
            problems.append("deactivate: the user stays inactive after its audit step failed")
        # 4. role create
        with failing_audit(db, roles_api.name_prefix):
            res = roles_api.create("rb")
        if res.status_code < 400:
            problems.append(f"role create answered {res.status_code} although its audit step failed")
        if db.run("SELECT 1 FROM roles WHERE lower(name) LIKE :p", p=roles_api.name_prefix.lower() + "%"):
            problems.append("role create: the role stays saved after its audit step failed")
        # 5. role change
        role_id = roles_api.create("rbc").json()["data"]["roleId"]
        marker = "RBCHG" + uuid.uuid4().hex[:8]
        with failing_audit(db, marker):
            res = roles_api.call("PUT", f"/roles/{role_id}", json={"name": f"{roles_api.name_prefix} rbc", "description": marker, "status": "ACTIVE", "reason": "pytest"})
        if res.status_code < 400:
            problems.append(f"role change answered {res.status_code} although its audit step failed")
        if db.run("SELECT description FROM roles WHERE id = CAST(:r AS uuid)", r=role_id)[0][0] == marker:
            problems.append("role change: the new description stays saved after its audit step failed")
        # 6. role assignment
        base, _ = made.role({})
        target, _ = made.role({"users.view": "COMPANY"})
        member = made.user(base)[1]
        why = "RBASG" + uuid.uuid4().hex[:8]
        with failing_audit(db, why):
            res = ra.assign(target, [member], reason=why)
        if res.status_code < 400:
            problems.append(f"role assignment answered {res.status_code} although its audit step failed")
        if db.run("SELECT count(*) FROM user_company_roles WHERE role_id = CAST(:r AS uuid)", r=target)[0][0]:
            problems.append("role assignment: the user keeps the role after its audit step failed")
        # 7. permission matrix save
        matrix_role = mx.new_role()
        why = "RBMTX" + uuid.uuid4().hex[:8]
        with failing_audit(db, why):
            res = mx.save([{"roleId": matrix_role, "permissionKey": "users.view", "scope": "COMPANY"}], reason=why)
        if res.status_code < 400:
            problems.append(f"matrix save answered {res.status_code} although its audit step failed")
        if db.run("SELECT 1 FROM permission_matrix_versions WHERE reason = :r", r=why) or mx.cell(matrix_role, "users.view").get("scope") == "COMPANY":
            problems.append("matrix save: the new scope or version stays saved after its audit step failed")
        assert not problems, "; ".join(problems)
