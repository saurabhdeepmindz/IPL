"""
@file          test_security_outbound_limits.py
@module        Security tests, outside calls

@description
Retry and breaker tests. In plain words: a failing outside system is retried a few times with growing waits, then left alone.

@author        Deepmindz AMS team
@version       0.1.0
@since         2026-11-29

@story         US-SEC01-013
@subtask       ST-SEC01-013-BE-04, ST-SEC01-013-BE-05
@lld           LLD-EPIC-SEC-01 v0.10 §6.16
@lld-file      docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.10.md
@pseudo-source docs/modules/SEC/lld/EPIC-SEC-01/pseudo-code/tests/api/test_security_outbound_limits.py
@lld-synced    v0.10
@status        built
"""

import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SPEC = "libs/security/src/outbound/retry-breaker.spec.ts"


class TestRetryAndBreaker:
    """TestRetryAndBreaker.

    In plain words: SC-A10-03: outside calls are retried with growing waits, stop after the stated number, are paused by a breaker and are capped.

    No route of the running API calls an outside system yet (the identity and SAP adapters are stubs until IPL gives details, baseline gap 11), so there is nothing to point at a stubbed failing service through the API. The proof is the in-process spec of the client with a stand-in that fails, a fake clock and a fake wait (decision L-13); this test runs that spec and fails when it fails.

    @rtm
      epics: EPIC-SEC-01
      stories: US-SEC01-013
      workflows: none (platform)
    @owasp A10 AC-SEC-PLT-57  (SC-A10-03)
    """

    def test_retries_back_off_and_breaker_opens(self):
        """@tc TC-SEC01-013-S03 @story US-SEC01-013 @ac AC-US-SEC01-013-03 @subtask ST-SEC01-013-BE-04
        @owasp A10 AC-SEC-PLT-57  (SC-A10-03)
        In plain words: the spec shows growing waits that stop at the stated number, a breaker that opens after repeated failures and closes after a success, and a cap on calls at once.
        """
        done = subprocess.run(f"npx jest {SPEC} --silent", cwd=ROOT, shell=True, capture_output=True, text=True, timeout=600)
        assert done.returncode == 0, done.stdout[-1500:] + done.stderr[-1500:]
