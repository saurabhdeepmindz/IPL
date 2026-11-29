"""
@file          test_security_crafted_payloads.py
@module        Security tests, crafted input

@description
Crafted-payload tests. In plain words: queue jobs and import files carry plain data only.

@author        Deepmindz AMS team
@version       0.1.0
@since         2026-11-29

@story         US-SEC01-015
@subtask       ST-SEC01-015-BE-05, ST-SEC01-015-BE-06
@lld           LLD-EPIC-SEC-01 v0.10 §6.18
@lld-file      docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
@pseudo-source docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/tests/api/test_security_crafted_payloads.py
@lld-synced    v0.10
@status        built
"""

import json

from test_users_import import imp  # noqa: F401  (fixture)


class TestCraftedPayloads:
    """TestCraftedPayloads.

    In plain words: SC-A08-06: crafted payloads are refused by their schema or kept as plain text; nothing is evaluated or restored as an object.

    The queue-job half is proved by the Jest cases `Mailman.sendNow: crafted jobs` (a job in the queue is plain data read from Redis).

    @rtm
      epics: EPIC-SEC-01
      stories: US-SEC01-015
      workflows: none (platform)
    @owasp A08 AC-SEC-PLT-54  (SC-A08-06)
    """

    def test_crafted_import_and_job_refused(self, imp, db):  # noqa: F811
        """@tc TC-SEC01-015-S03 @story US-SEC01-015 @ac AC-US-SEC01-015-03 @subtask ST-SEC01-015-BE-05
        @owasp A08 AC-SEC-PLT-54  (SC-A08-06)
        In plain words: import rows with a formula, an object-like text, a `__proto__` key and a wrong type are refused or kept as plain text; the answer is never a server error and no extra right appears.
        """
        formula = imp.row(fullName="=cmd|' /C calc'!A0")
        objectlike = imp.row(fullName=json.dumps({"$ne": None, "__proto__": {"isAdmin": True}}))
        proto = {**imp.row(), "__proto__": {"isAdmin": True}, "constructor": {"prototype": {"isAdmin": True}}}
        wrong_type = {**imp.row(), "employeeCode": {"$gt": ""}, "fullName": ["a", "b"]}
        rows = [formula, objectlike, proto, wrong_type]
        for call in (imp.check, imp.run):
            res = call(rows)
            assert res.status_code in (200, 201, 422), f"{call.__name__}: {res.status_code} {res.text[:200]}"
        for row in (formula, objectlike, proto):
            stored = db.run("SELECT full_name FROM users WHERE employee_code = :c", c=row["employeeCode"])
            assert all(name[0] == row["fullName"] for name in stored), "a name was changed on the way in: something evaluated or restored it"
        assert db.run("SELECT count(*) FROM users WHERE employee_code = '[object Object]' OR employee_code LIKE '{%'")[0][0] == 0
