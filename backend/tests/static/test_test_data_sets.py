"""
@file           test_test_data_sets.py
@module         Test data, checks
@description    Checks datasets.json and the guard of seed_test_data.py. In plain words: codes are unique and inside their range, roles and companies are real, and the script refuses to run outside a test or staging database.
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-30
@status         built
"""
import importlib.util
import json
import re
from pathlib import Path

import pytest

DATA_DIR = Path(__file__).resolve().parents[1] / "data"
DATA = json.loads((DATA_DIR / "datasets.json").read_text(encoding="utf-8"))
ROLES = {"ADMINISTRATOR", "INITIATOR", "PROCESSOR", "FINANCE", "REPORT_VIEWER", "AUDITOR"}
COMPANIES = {"IPL", "IPLFB"}


def _load():
    spec = importlib.util.spec_from_file_location("seed_test_data", DATA_DIR / "seed_test_data.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


class TestDataSets:
    """Checks of the named data sets. @rtm epics: none (test support)"""

    def test_codes_are_unique_and_in_range(self):
        codes = [u["code"] for s in DATA["sets"].values() for u in s["users"]]
        assert len(codes) == len(set(codes)), "an employee code is used twice"
        assert all(re.fullmatch(r"600\d\d", c) for c in codes), "codes must be 60001 to 60099"

    def test_roles_and_companies_exist(self):
        for s in DATA["sets"].values():
            for u in s["users"]:
                for role, company in u["roles"]:
                    assert role in ROLES and company in COMPANIES, f"{u['code']}: unknown role or company"

    def test_every_set_has_purpose_and_users(self):
        for name, s in DATA["sets"].items():
            assert s["purpose"] and s["usedBy"] and s["users"], f"set {name} is incomplete"

    def test_guard_refuses_other_environments(self, monkeypatch):
        mod = _load()
        monkeypatch.setattr(mod, "DB_URL", "postgresql://u:p@db.example.com:5432/ams")
        monkeypatch.setenv("AMS_ENVIRONMENT", "production")
        with pytest.raises(SystemExit):
            mod.guard()
        monkeypatch.delenv("AMS_ENVIRONMENT")
        with pytest.raises(SystemExit):
            mod.guard()  # no name and a host that is not local
        monkeypatch.setenv("AMS_ENVIRONMENT", "staging")
        mod.guard()  # a named staging database is accepted
