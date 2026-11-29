"""
@file          test_security_line_breaks.py
@module        Security tests, line breaks

@description
Line-break tests. In plain words: values with line breaks cannot forge a header, a log entry or a recipient.

@author        Deepmindz AMS team
@version       0.1.0
@since         2026-11-29

@story         US-SEC01-015
@subtask       ST-SEC01-015-BE-03, ST-SEC01-015-BE-06
@lld           LLD-EPIC-SEC-01 v0.10 §6.18
@lld-file      docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
@pseudo-source docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/tests/api/test_security_line_breaks.py
@lld-synced    v0.10
@status        built
"""

import time

import requests
from conftest import AUTH, trap_messages, user_email

ATTACKER = "attacker@example.invalid"
CR, LF = chr(13), chr(10)


class TestLineBreaks:
    """TestLineBreaks.

    In plain words: SC-A03-06: line breaks cannot forge a header, a log entry or a recipient.

    The log part is proved by the unit tests of `LogValueEncoder` (the log of a running API is not read by a test); this test proves the answer headers and the mail trap.

    @rtm
      epics: EPIC-SEC-01
      stories: US-SEC01-015
      workflows: none (platform)
    @owasp A03 AC-SEC-PLT-43  (SC-A03-06)
    """

    def test_no_forged_header_log_or_recipient(self, db, local_user):
        """@tc TC-SEC01-015-S01 @story US-SEC01-015 @ac AC-US-SEC01-015-01 @subtask ST-SEC01-015-BE-03
        @owasp A03 AC-SEC-PLT-43  (SC-A03-06)
        In plain words: values with line breaks in the forgot-password fields add no response header, no recipient and no Bcc (an HTTP client refuses line breaks in a request header, so only body fields are sent).
        """
        _, code = local_user()
        address = user_email(db, code)
        crafted = [
            {"employeeCode": code, "email": f"{address}{CR}{LF}Bcc: {ATTACKER}"},
            {"employeeCode": f"{code}{CR}{LF}Bcc: {ATTACKER}", "email": address},
            {"employeeCode": code, "email": f"{address},{ATTACKER}"},
        ]
        for body in crafted:
            res = requests.post(f"{AUTH}/password/forgot", json=body, timeout=15)
            assert "x-injected" not in {k.lower() for k in res.headers}, "a header was forged from a value with line breaks"
            assert "bcc" not in {k.lower() for k in res.headers}
        time.sleep(2)
        assert trap_messages(ATTACKER) == [], "a message reached the address that was smuggled in after a line break"
        for item in trap_messages(address):
            assert "Bcc" not in item["Content"]["Headers"], "a Bcc header was forged"
            assert item["Content"]["Headers"].get("To", [""])[0].count("@") == 1, "more than one recipient"
