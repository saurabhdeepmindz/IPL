"""
@file          test_security_random_bits.py
@module        Security tests, tokens

@description
Token size test. In plain words: the single sign-on state and the reset-link token have at least 128 bits.

@author        Deepmindz AMS team
@version       0.1.0
@since         2026-11-29

@story         US-SEC01-014
@subtask       ST-SEC01-014-BE-02, ST-SEC01-014-BE-06
@lld           LLD-EPIC-SEC-01 v0.10 §6.17
@lld-file      docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
@pseudo-source docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/tests/api/test_security_random_bits.py
@lld-synced    v0.10
@status        built
"""

import re

import requests
from conftest import AUTH, link_token, user_email, wait_for_mail

MIN_BITS = 128


def _bits(token: str) -> int:
    """A conservative size of a token: 4 bits a character for hexadecimal, 6 for the URL-safe alphabet."""
    return len(token) * (4 if re.fullmatch(r"[0-9a-f]+", token) else 6)


class TestRandomBits:
    """TestRandomBits.

    In plain words: SC-A02-07: tokens come from the secure random source and are long enough.

    @rtm
      epics: EPIC-SEC-01
      stories: US-SEC01-014
      workflows: none (platform)
    @owasp A02 AC-SEC-PLT-42  (SC-A02-07)
    """

    def test_tokens_have_enough_bits(self, db, local_user):
        """@tc TC-SEC01-014-S02 @story US-SEC01-014 @ac AC-US-SEC01-014-02 @subtask ST-SEC01-014-BE-02
        @owasp A02 AC-SEC-PLT-42  (SC-A02-07)
        In plain words: the single sign-on state and the reset-link token each have at least 128 bits.
        """
        start = requests.get(f"{AUTH}/sso/start", allow_redirects=False, timeout=10)
        state = re.search(r"state=([^&]+)", start.headers["location"]).group(1)
        assert _bits(state) >= MIN_BITS, f"single sign-on state has {_bits(state)} bits"
        _, code = local_user()
        address = user_email(db, code)
        assert requests.post(f"{AUTH}/password/forgot", json={"employeeCode": code, "email": address}, timeout=15).status_code == 202
        token = link_token(wait_for_mail(address, "Reset your AMS password"))
        assert _bits(token) >= MIN_BITS, f"reset token has {_bits(token)} bits"
