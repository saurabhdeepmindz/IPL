"""
@file           preflight.py
@module         Test support
@description    Gate preflight. In plain words: before any test run it checks the environment (Docker, database, Redis, both APIs, exactly one mail worker, the mail trap, the privileged account, the demo data), prints one table and stops with the fix named when a row is red.
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-30
@status         built

@defect         DEF-ENV-001, DEF-ENV-002, DEF-ENV-003, DEF-ENV-004

Usage (from backend/):  python tests/preflight/preflight.py [--fix]
  --fix  unlocks the privileged account (10001) when it is locked and removes the test users that earlier runs left behind when they pass the limit; nothing else is changed.
Environment: AMS_API_URL, AUTH_API_URL, MAIL_TRAP_URL (defaults as in tests/api/conftest.py); the database and Redis are reached through their Docker containers.
Standard library only.
"""
import argparse
import os
import subprocess
import sys
import urllib.request
from dataclasses import dataclass
from typing import Callable

API = os.environ.get("AMS_API_URL", "http://localhost:3100/api/v1").rsplit("/api/v1", 1)[0]
AUTH = os.environ.get("AUTH_API_URL", "http://localhost:3200/api/v1").rsplit("/api/v1", 1)[0]
TRAP = os.environ.get("MAIL_TRAP_URL", "http://localhost:8025")
PG = os.environ.get("PREFLIGHT_PG_CONTAINER", "backend-postgres-1")
REDIS = os.environ.get("PREFLIGHT_REDIS_CONTAINER", "backend-redis-1")
ADMIN = "10001"
DEMO_COUNT = 16
LEFTOVER_LIMIT = 200


@dataclass
class Result:
    name: str
    ok: bool
    detail: str
    fix: str


@dataclass
class Check:
    name: str
    run: Callable[[bool], Result]


def _run(cmd: list[str], timeout: int = 20) -> tuple[int, str]:
    try:
        p = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
        return p.returncode, (p.stdout or "") + (p.stderr or "")
    except (OSError, subprocess.TimeoutExpired) as e:
        return 1, str(e)


def _get(url: str) -> int:
    try:
        with urllib.request.urlopen(url, timeout=5) as r:
            return r.status
    except Exception:
        return 0


def _sql(sql: str) -> tuple[int, str]:
    return _run(["docker", "exec", PG, "psql", "-U", "ams", "-d", "ams", "-tAc", sql])


def judge_workers(count: int) -> Result:
    if count == 1:
        return Result("mail worker", True, "exactly one mail worker is running", "")
    if count == 0:
        return Result("mail worker", False, "no mail worker is running (mail tests fail)", "start it: bash tests/preflight/start-test-environment.sh")
    return Result("mail worker", False, f"{count} mail workers are running (an old one takes retry jobs without the retry settings)", "stop all and start one: bash tests/preflight/start-test-environment.sh")


def count_workers() -> int:
    if os.name == "nt":
        code, out = _run(["powershell", "-NoProfile", "-Command", "(Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object { $_.CommandLine -like '*background-worker*' } | Measure-Object).Count"])
    else:
        code, out = _run(["bash", "-c", "pgrep -fc 'background-worker' || true"])
    try:
        return int(out.strip().splitlines()[-1])
    except (ValueError, IndexError):
        return -1


def checks() -> list[Check]:
    def docker(fix):
        code, out = _run(["docker", "ps", "--format", "{{.Names}}"])
        have = out.split()
        ok = code == 0 and PG in have and REDIS in have
        return Result("docker", ok, "containers: " + (", ".join(have) or "none"), "start Docker Desktop, then: docker start " + PG + " " + REDIS + " backend-mailtrap-1")

    def database(fix):
        code, out = _sql("select 1")
        return Result("database", code == 0 and out.strip() == "1", "answers" if code == 0 else out.strip()[:80], "docker start " + PG)

    def redis(fix):
        code, out = _run(["docker", "exec", REDIS, "redis-cli", "ping"])
        return Result("redis", code == 0 and "PONG" in out, "PONG" if "PONG" in out else out.strip()[:80], "docker start " + REDIS)

    def api(name, base):
        def run(fix):
            st = _get(base + "/api/v1/health")
            return Result(name, st == 200, f"health answers {st}", "bash tests/preflight/start-test-environment.sh")
        return run

    def worker(fix):
        return judge_workers(count_workers())

    def trap(fix):
        st = _get(TRAP + "/api/v2/messages")
        return Result("mail trap", st == 200, f"answers {st}", "docker start backend-mailtrap-1")

    def admin(fix):
        code, out = _sql(f"select status || ',' || failed_attempts from users where employee_code='{ADMIN}'")
        row = out.strip()
        if code != 0 or not row:
            return Result("administrator account", False, "the seeded Administrator is missing", "npm run seed:all")
        status, attempts = row.split(",")
        if status == "ACTIVE" and attempts == "0":
            return Result("administrator account", True, "10001 is Active, 0 failed attempts", "")
        if fix:
            _sql(f"update users set status='ACTIVE', failed_attempts=0, locked_until=null where employee_code='{ADMIN}'")
            return Result("administrator account", True, f"10001 was {status} with {attempts} failed attempts: unlocked by --fix", "")
        return Result("administrator account", False, f"10001 is {status} with {attempts} failed attempts", "python tests/preflight/preflight.py --fix")

    def demo(fix):
        code, out = _sql("select count(*) from users where employee_code between '49000' and '49099'")
        n = int(out.strip() or -1) if code == 0 else -1
        ok = n in (0, DEMO_COUNT)
        return Result("demo data", ok, f"{n} demo accounts (0 or {DEMO_COUNT} is a clean state)", "uv run --with pg8000 python tests/data/seed_test_data.py reset")

    def leftovers(fix):
        where = "employee_code ~ '^[0-9]{5}$' AND employee_code::int >= 40000 AND email LIKE '%@example.invalid'"
        code, out = _sql(f"select count(*) from users where {where}")
        n = int(out.strip() or -1) if code == 0 else -1
        if 0 <= n <= LEFTOVER_LIMIT:
            return Result("test leftovers", True, f"{n} test users left behind by earlier runs (limit {LEFTOVER_LIMIT})", "")
        if fix and n > LEFTOVER_LIMIT:
            run_code, run_out = _run(["uv", "run", "--with", "pg8000", "python", "tests/api/cleanup_test_users.py", "--apply"], timeout=120)
            return Result("test leftovers", run_code == 0, f"{n} test users were left behind; cleaned by --fix" if run_code == 0 else run_out.strip()[-80:], "")
        return Result("test leftovers", False, f"{n} test users left behind: the journeys draw codes from small ranges and begin to collide (409)", "python tests/preflight/preflight.py --fix")

    return [Check("docker", docker), Check("database", database), Check("redis", redis), Check("admin api", api("admin api", API)), Check("auth api", api("auth api", AUTH)),
            Check("mail worker", worker), Check("mail trap", trap), Check("administrator account", admin), Check("demo data", demo), Check("test leftovers", leftovers)]


def report(results: list[Result]) -> int:
    width = max(len(r.name) for r in results)
    print("Preflight of the test environment")
    for r in results:
        print(f"  {'GREEN' if r.ok else 'RED  '}  {r.name.ljust(width)}  {r.detail}")
        if not r.ok and r.fix:
            print(f"         fix: {r.fix}")
    bad = [r for r in results if not r.ok]
    print(f"RESULT: {'PASS' if not bad else 'FAIL'} ({len(results) - len(bad)} of {len(results)} green)")
    return 1 if bad else 0


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--fix", action="store_true")
    a = ap.parse_args()
    sys.exit(report([c.run(a.fix) for c in checks()]))


if __name__ == "__main__":
    main()
