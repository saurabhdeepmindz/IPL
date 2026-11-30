"""
@file           seed_test_data.py
@module         Test data
@description    Builds or removes the named test accounts of datasets.json. In plain words: `seed` makes (or updates) the demo accounts of the sets you ask for; `reset` removes them; the script refuses to run unless the database is the test or staging one.
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-30
@status         built

Usage (from backend/):
  uv run --with pg8000 python tests/data/seed_test_data.py seed [--set accounts --set companies --set states]
  uv run --with pg8000 python tests/data/seed_test_data.py reset
Environment: AMS_DATABASE_URL (default postgresql://ams:ams@localhost:5433/ams); AMS_ENVIRONMENT must be `test` or `staging`
(when it is not set the script accepts only a database on localhost).
The seeded roles (npm run seed:all) and the companies must exist first.
"""
import argparse
import json
import os
import sys
import uuid
from datetime import date, timedelta
from pathlib import Path
from urllib.parse import urlparse

import pg8000.native

HERE = Path(__file__).resolve().parent
DB_URL = os.environ.get("AMS_DATABASE_URL", "postgresql://ams:ams@localhost:5433/ams")
DATA = json.loads((HERE / "datasets.json").read_text(encoding="utf-8"))


def guard() -> None:
    """Stops the script when the environment is not a test or staging one."""
    env = os.environ.get("AMS_ENVIRONMENT", "")
    host = urlparse(DB_URL).hostname or ""
    if env in ("test", "staging"):
        return
    if not env and host in ("localhost", "127.0.0.1"):
        return
    sys.exit(f"refused: AMS_ENVIRONMENT is '{env}' and the database host is '{host}'; test data is made only in the test or staging database")


def connect():
    u = urlparse(DB_URL)
    return pg8000.native.Connection(user=u.username, password=u.password, host=u.hostname, port=u.port or 5432, database=u.path.lstrip("/"))


def all_codes() -> list[str]:
    return [u["code"] for s in DATA["sets"].values() for u in s["users"]]


def remove(db, codes: list[str]) -> None:
    for code in codes:
        rows = db.run("SELECT id FROM users WHERE employee_code = :c", c=code)
        if not rows:
            continue
        uid = str(rows[0][0])
        for table in ("user_workspaces", "password_reset_tokens", "password_history", "one_time_passwords", "user_company_roles"):
            db.run(f"DELETE FROM {table} WHERE user_id = CAST(:u AS uuid)", u=uid)
        db.run("DELETE FROM audit_log WHERE entity_key = :c OR entity_key = :u", c=code, u=uid)
        db.run("DELETE FROM users WHERE id = CAST(:u AS uuid)", u=uid)


def seed(db, names: list[str]) -> dict[str, int]:
    pw_hash = DATA["meta"]["passwordHash"]
    roles = {r[1]: str(r[0]) for r in db.run("SELECT id, code FROM roles")}
    companies = {r[0] for r in db.run("SELECT code FROM companies")}
    if not roles or not companies:
        sys.exit("the roles and companies are missing: run `npm run seed:all` first")
    made = {"users": 0, "roles": 0}
    for name in names:
        for u in DATA["sets"][name]["users"]:
            remove(db, [u["code"]])  # repeatable: the account is rebuilt from the file
            uid = str(uuid.uuid4())
            status = u.get("status", "ACTIVE")
            locked = (f"now() + interval '{int(u['lockedMinutes'])} minutes'" if u.get("lockedMinutes") else "NULL")
            db.run(
                "INSERT INTO users (id, employee_code, full_name, email, auth_type, password_hash, must_change_password, status, failed_attempts, locked_until, updated_at) "
                f"VALUES (CAST(:id AS uuid), :code, :name, :email, 'LOCAL', :h, :m, CAST(:s AS \"UserStatus\"), :f, {locked}, now())",
                id=uid, code=u["code"], name=u["name"], email=f"demo{u['code']}@example.invalid", h=pw_hash,
                m=bool(u.get("mustChangePassword", False)), s=status, f=int(u.get("failedAttempts", 0)),
            )
            made["users"] += 1
            for role_code, company in u["roles"]:
                if role_code not in roles or company not in companies:
                    sys.exit(f"unknown role {role_code} or company {company} for {u['code']}")
                vf = date.today() + timedelta(days=int(u.get("validFromDays", -30)))
                vt = date.today() + timedelta(days=int(u["validToDays"])) if "validToDays" in u else None
                db.run(
                    "INSERT INTO user_company_roles (id, user_id, role_id, company_code, valid_from, valid_to, assigned_by) "
                    "VALUES (CAST(:id AS uuid), CAST(:u AS uuid), CAST(:r AS uuid), :c, :vf, :vt, '10001')",
                    id=str(uuid.uuid4()), u=uid, r=roles[role_code], c=company, vf=vf, vt=vt,
                )
                made["roles"] += 1
    return made


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("action", choices=["seed", "reset", "counts"])
    ap.add_argument("--set", action="append", dest="sets")
    a = ap.parse_args()
    guard()
    db = connect()
    try:
        if a.action == "seed":
            names = a.sets or list(DATA["sets"])
            bad = [n for n in names if n not in DATA["sets"]]
            if bad:
                sys.exit(f"unknown set {bad}")
            print("seeded:", seed(db, names))
        elif a.action == "reset":
            remove(db, all_codes())
            print("removed the accounts of datasets.json")
        have = db.run("SELECT count(*) FROM users WHERE employee_code = ANY(:c)", c=all_codes())[0][0]
        print(f"demo accounts present: {have} of {len(all_codes())}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
