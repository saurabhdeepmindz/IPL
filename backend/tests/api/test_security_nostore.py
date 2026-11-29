"""
@file          test_security_nostore.py
@module        Security tests, caching

@description
No-store tests. In plain words: sensitive answers tell browsers and proxies not to keep them.

@author        Deepmindz AMS team
@version       0.1.0
@since         2026-11-29

@story         US-SEC01-014
@subtask       ST-SEC01-014-BE-01, ST-SEC01-014-BE-06
@lld           LLD-EPIC-SEC-01 v0.10 §6.17
@lld-file      docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
@pseudo-source docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/tests/api/test_security_nostore.py
@lld-synced    v0.10
@status        built
"""

import requests
from conftest import AUTH, TEST_PASSWORD, bearer
from test_session_idle import a_session


class TestNoStore:
    """TestNoStore.

    In plain words: SC-A02-06: sensitive answers carry the do-not-store header.

    @rtm
      epics: EPIC-SEC-01
      stories: US-SEC01-014
      workflows: none (platform)
    @owasp A02 AC-SEC-PLT-41  (SC-A02-06)
    """

    def test_sensitive_answers_not_stored(self, api, db, local_user, grant_role, admin_token):
        """@tc TC-SEC01-014-S01 @story US-SEC01-014 @ac AC-US-SEC01-014-01 @subtask ST-SEC01-014-BE-01
        @owasp A02 AC-SEC-PLT-41  (SC-A02-06)
        In plain words: sign-in, refresh, session, the profile, a user record and the user list carry `Cache-Control: no-store`.
        """
        _, code, token, cookie = a_session(local_user, grant_role, db)
        sampled = [
            ("sign-in", requests.post(f"{AUTH}/sign-in", json={"employeeCode": code, "password": TEST_PASSWORD}, timeout=15)),
            ("session", requests.get(f"{AUTH}/session", headers=bearer(token), timeout=15)),
            ("me", requests.get(f"{api}/me", headers=bearer(token), timeout=15)),
            ("user record", requests.get(f"{api}/users/{code}", headers=bearer(admin_token), timeout=15)),
            ("user list", requests.get(f"{api}/users", headers=bearer(admin_token), timeout=15)),
            ("refresh", requests.post(f"{AUTH}/refresh", headers={"Cookie": f"ams_refresh={cookie}"}, timeout=15)),
        ]
        missing = [f"{name} ({res.status_code})" for name, res in sampled if "no-store" not in res.headers.get("Cache-Control", "")]
        assert not missing, f"answers without no-store: {missing}"
