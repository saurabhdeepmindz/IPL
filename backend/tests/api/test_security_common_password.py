"""
@file          test_security_common_password.py
@module        Security tests, passwords

@description
Common-password tests. In plain words: a listed password is refused and an unlisted one is accepted.

@author        Deepmindz AMS team
@version       0.1.0
@since         2026-11-29

@story         US-SEC01-014
@subtask       ST-SEC01-014-BE-05, ST-SEC01-014-BE-06
@lld           LLD-EPIC-SEC-01 v0.10 §6.17
@lld-file      docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
@pseudo-source docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/tests/api/test_security_common_password.py
@lld-synced    v0.10
@status        built
"""

import requests
from conftest import AUTH, make_reset_token


def _reset(token: str, password: str) -> requests.Response:
    return requests.post(f"{AUTH}/password/reset", json={"token": token, "newPassword": password}, timeout=15)


class TestCommonPassword:
    """TestCommonPassword.

    In plain words: SC-A07-07: a common password is refused with the standard error.

    @rtm
      epics: EPIC-SEC-01
      stories: US-SEC01-014
      workflows: none (platform)
    @owasp A07 AC-SEC-PLT-52  (SC-A07-07)
    """

    def test_listed_password_refused(self, db, local_user):
        """@tc TC-SEC01-014-S04 @story US-SEC01-014 @ac AC-US-SEC01-014-04 @subtask ST-SEC01-014-BE-05
        @owasp A07 AC-SEC-PLT-52  (SC-A07-07)
        In plain words: a password on the common list that meets the other rules is refused naming the field; a strong password that is not on the list is accepted. The test environment has the setting on (auto).
        """
        user_id, _ = local_user()
        refused = _reset(make_reset_token(db, user_id), "P@ssw0rd")
        assert refused.status_code == 422, refused.text
        error = refused.json()["error"]
        assert error["code"] == "PASSWORD_POLICY"
        assert [f["field"] for f in error["fields"]] == ["password"]
        assert "less common" in error["fields"][0]["message"]
        assert _reset(make_reset_token(db, user_id), "Zq7!vLm#9xTk").status_code == 200
