"""
@file           test_security_audit.py
@module         Security tests
@description    Security tests of story US-SEC01-006, audit events, masking and the audit chain. In plain words: changes are written to the audit log with the actor and the company; secrets never reach the log; answers hold no hash or secret field; every new audit row is linked to the row before it in the chain of its company, and an edited row is found by an independent check.
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-29

@epic           EPIC-SEC-01
@story          US-SEC01-006
@subtask        ST-SEC01-006-BE-05
@lld            LLD-EPIC-SEC-01 v0.2 6
@lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.2.md
@status         built
"""

import hashlib
import json

import requests
from conftest import bearer
from test_permission_matrix import mx  # noqa: F401  (fixture: matrix helpers as the Administrator)
from test_users_write import wr  # noqa: F401  (fixture: user write helpers as the Administrator)

GENESIS = "0" * 64
COLUMNS = "seq, chain, prev_hash, entry_hash, actor, company_code, kind, entity, entity_key, reason, permission_key, code, created_at, before, after"


def canonical_json(value) -> str:
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False)


def entry_hash(prev: str, r: dict) -> str:
    """The hash of a row, computed here from its fields (the same rule as AuditChain.hash in the back end)."""
    at = r["created_at"]
    stamp = at.strftime("%Y-%m-%dT%H:%M:%S.") + f"{at.microsecond // 1000:03d}Z"
    text = "\u001f".join([prev, r["chain"], r["actor"], r["company_code"] or "", r["kind"], r["entity"] or "", r["entity_key"] or "", r["reason"] or "", r["permission_key"] or "", r["code"] or "", stamp, canonical_json(r["before"]), canonical_json(r["after"])])
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def chain_rows(db, chain: str, last: int) -> list[dict]:
    rows = db.run(f"SELECT {COLUMNS} FROM audit_log WHERE chain = :c ORDER BY seq DESC LIMIT :n", c=chain, n=last)
    names = [c.strip() for c in COLUMNS.split(",")]
    return [dict(zip(names, r)) for r in reversed(rows)]


def first_break(rows: list[dict]) -> tuple[int, str] | None:
    """Walks rows in order of writing: each must name the hash of the row before, and its own hash must match its fields."""
    for i, r in enumerate(rows):
        if i > 0 and r["prev_hash"] != rows[i - 1]["entry_hash"]:
            return r["seq"], "removed-or-reordered"
        if entry_hash(r["prev_hash"], r) != r["entry_hash"]:
            return r["seq"], "changed"
    return None


def test_tc_sec01_006_s01(mx, db):  # noqa: F811
    """@tc TC-SEC01-006-S01
    @story US-SEC01-006
    @ac AC-SEC-PLT-36
    @subtask ST-SEC01-006-BE-05
    In plain words: a change of the permission matrix is written to the audit log with the actor, the company and the reason.
    """
    role = mx.new_role()
    done = mx.save([{"roleId": role, "permissionKey": "users.view", "allowed": True, "scope": "COMPANY"}])
    assert done.status_code == 200, done.text
    row = db.run("SELECT actor, kind, entity, reason, chain FROM audit_log WHERE id = CAST(:i AS uuid)", i=done.json()["data"]["auditId"])[0]
    assert row[1] == "CHANGE" and row[2] == "PermissionMatrix" and mx.reason in row[3] and row[0] and row[4]


def test_tc_sec01_006_s02(wr, db):  # noqa: F811
    """@tc TC-SEC01-006-S02
    @story US-SEC01-006
    @ac AC-SEC-PLT-37
    @subtask ST-SEC01-006-BE-05
    In plain words: a one-time password and other secrets never reach the audit log: no row written for a new user holds a password, a hash or a token field.
    """
    created = wr.create(wr.body())
    assert created.status_code == 201, created.text
    code = created.json()["data"]["employeeCode"]
    ids = [str(r[0]) for r in db.run("SELECT id FROM users WHERE employee_code = :c", c=code)]
    text = " ".join(str(r[0]) for r in db.run("SELECT coalesce(after::text,'') || coalesce(before::text,'') FROM audit_log WHERE entity_key = ANY(:k)", k=ids + [code]))
    assert text, "no audit row for the new user"
    for key in ("password", "hash", "token", "otp", "secret"):
        assert f'"{key}"' not in text.lower() or '[removed]' in text, key
    assert "$2" not in text


def test_tc_sec01_006_s03(api, admin_token):
    """@tc TC-SEC01-006-S03
    @story US-SEC01-006
    @ac AC-SEC-PLT-10
    @subtask ST-SEC01-006-BE-05
    In plain words: the answers of the user routes hold no password, hash or token field.
    """
    head = bearer(admin_token)
    for path in ("/users", "/users/10001", "/me"):
        text = requests.get(f"{api}{path}", headers=head, timeout=10).text.lower()
        for forbidden in ("password_hash", "passwordhash", "refreshtoken", "token_hash", "$2b$", "$2a$"):
            assert forbidden not in text, f"{path} shows {forbidden}"


def test_tc_sec01_006_s04(mx, db):  # noqa: F811
    """@tc TC-SEC01-006-S04
    @story US-SEC01-006
    @ac AC-SEC-PLT-34
    @subtask ST-SEC01-006-BE-05
    In plain words: new audit rows of a company form a chain (each names the hash of the row before it); an independent check recomputes every hash and finds nothing wrong; a row edited in the database is found at that row, and the check is clean again when the edit is undone.
    """
    for _ in range(3):
        role = mx.new_role()
        assert mx.save([{"roleId": role, "permissionKey": "users.view", "allowed": True, "scope": "COMPANY"}]).status_code == 200
    company = db.run("SELECT company_code FROM audit_log WHERE chain IS NOT NULL AND company_code IS NOT NULL ORDER BY seq DESC LIMIT 1")
    chain = company[0][0] if company else "GLOBAL"
    rows = chain_rows(db, chain, 6)
    assert len(rows) >= 3 and all(r["chain"] == chain and len(r["entry_hash"]) == 64 for r in rows)
    assert first_break(rows) is None
    victim = rows[-2]
    db.run("UPDATE audit_log SET reason = :r WHERE seq = :s", r="edited by hand", s=victim["seq"])
    try:
        assert first_break(chain_rows(db, chain, 6)) == (victim["seq"], "changed")
    finally:
        db.run("UPDATE audit_log SET reason = :r WHERE seq = :s", r=victim["reason"], s=victim["seq"])
    assert first_break(chain_rows(db, chain, 6)) is None
