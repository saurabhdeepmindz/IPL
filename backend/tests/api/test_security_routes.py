"""
@file           test_security_routes.py
@module         Security tests
@description    Security tests of story US-SEC01-001, deny by default. In plain words: the route lister names every route of both APIs; every route that is not on the written public list answers 401 to a call with no token and to a call with a bad token, and the public list is exact: a new route without a guard fails the test.
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-29

@epic           EPIC-SEC-01
@story          US-SEC01-001
@subtask        ST-SEC01-001-BE-02
@lld            LLD-EPIC-SEC-01 v0.2 6
@lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.2.md
@status         built
"""

import json
import os
import re
import subprocess
from pathlib import Path

import pytest
import requests
from conftest import AUTH, API
from public_routes import PUBLIC

BACKEND = Path(__file__).resolve().parents[2]
AUTH_ROOT = AUTH.rsplit("/auth", 1)[0]


@pytest.fixture(scope="module")
def routes() -> list[dict]:
    """Every route of both APIs, as the route lister finds it (it starts each API without listening)."""
    env = {**os.environ, "APP_ENV": os.environ.get("APP_ENV", "test")}
    run = subprocess.run(["node", "scripts/list-routes.js"], cwd=BACKEND, env=env, capture_output=True, text=True, timeout=180)
    assert run.returncode == 0, run.stdout + run.stderr
    rows: list[dict] = []
    for app in ("ams-apis", "auth-apis"):
        rows += json.loads((BACKEND / "rbac-out" / f"routes-{app}.json").read_text(encoding="utf-8"))
    assert rows, "the route lister found no routes"
    return rows


def url(row: dict) -> str:
    path = re.sub(r":\w+", "ZZ999", row["path"])
    return (API if row["app"] == "ams-apis" else AUTH_ROOT) + path


def call(row: dict, headers: dict | None = None) -> requests.Response:
    body = {} if row["method"] in ("POST", "PUT", "PATCH") else None
    return requests.request(row["method"], url(row), json=body, headers=headers or {}, timeout=15)


def test_tc_sec01_001_s01(routes):
    """@tc TC-SEC01-001-S01
    @story US-SEC01-001
    @ac AC-SEC-PLT-01
    @subtask ST-SEC01-001-BE-02
    In plain words: every route that is not on the public list answers 401 to a call with no token and 401 to a call with a bad token.
    """
    closed = [r for r in routes if r["protected"] and (r["app"], r["method"], r["path"]) not in PUBLIC]
    assert closed, "no protected route found: the lister or the marks are wrong"
    wrong = []
    for row in closed:
        for headers in ({}, {"Authorization": "Bearer not-a-token"}):
            status = call(row, headers).status_code
            if status != 401:
                wrong.append(f"{row['app']} {row['method']} {row['path']} answered {status} with headers {sorted(headers)}")
    assert not wrong, "\n".join(wrong)


def test_tc_sec01_001_s01b(routes):
    """@tc TC-SEC01-001-S01
    @story US-SEC01-001
    @ac AC-SEC-PLT-01
    @subtask ST-SEC01-001-BE-02
    In plain words: the public list is exact: the routes without a guard are the routes on the written list, no more and no fewer.
    """
    open_now = {(r["app"], r["method"], r["path"]) for r in routes if not r["protected"]}
    assert open_now - PUBLIC == set(), f"routes without a guard that are not on the public list: {sorted(open_now - PUBLIC)}"
    assert PUBLIC - open_now == set(), f"routes on the public list that are guarded or gone: {sorted(PUBLIC - open_now)}"
