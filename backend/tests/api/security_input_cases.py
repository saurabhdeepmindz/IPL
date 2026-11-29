"""
@file           security_input_cases.py
@module         Security tests
@description    Negative cases of the input rules. In plain words: for the create-user contract, one list of values that break each field rule.
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-29

@epic           EPIC-SEC-01
@story          US-SEC01-002
@subtask        ST-SEC01-002-BE-01
@lld            LLD-EPIC-SEC-01 v0.2 6
@lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.2.md
@status         built
"""

INPUT_CASES: dict[str, list] = {
    "employeeCode": ["", "12", "abcde", "1234567", "9" * 40],
    "email": ["bad", "a@b", "@example.com", "x" * 300 + "@example.com"],
    "fullName": ["", "x" * 600],
    "mobile": ["12", "abcdefghij", "9" * 40],
}


class InputCases:
    """The cases for one contract."""

    @staticmethod
    def for_contract(name: str) -> dict[str, list]:
        if name != "create-user":
            raise KeyError(name)
        return INPUT_CASES
