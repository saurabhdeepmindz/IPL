"""
@file           test_users_gaps.py
@module         API contract tests, gaps of the first test-case review
@description    Tests for the cases that the review of 30 Nov 2026 found without a test. In plain words: a user must have at least one company with one role, a valid-to date cannot be before the valid-from date, and Report Viewer may be added to a user who already has a business role.
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-30

@epic           EPIC-ADM-01
@story          US-ADM01-003
@subtask        ST-ADM01-003-BE-04
@lld            LLD-EPIC-ADM-01 v0.32 §6.2
@lld-file       docs/modules/ADM-A1/lld/EPIC-ADM-01/LLD-EPIC-ADM-01-Users-Roles-and-Permissions-v0.32.md
@status         built
"""
import requests
from conftest import bearer
from test_users_write import wr  # noqa: F401  (fixture)
from test_role_assignment import ra  # noqa: F401  (fixture)


def _fields(res) -> list[str]:
    return [f["field"] for f in res.json().get("error", {}).get("fields", [])]


def test_company_and_role_are_required(wr):  # noqa: F811
    """
    @tc TC-ADM01-003-V03
    @story US-ADM01-003
    @ac AC-US003-03
    @subtask ST-ADM01-003-BE-04
    In plain words: a user with no company, or a company with no role, is refused with 422 and nothing is saved.
    """
    code = wr.code()
    none = wr.create(wr.body(code, companies=[]))
    assert none.status_code == 422 and "companies" in _fields(none), none.text
    no_role = wr.create(wr.body(wr.code(), companies=[{"companyCode": "IPL", "roleIds": [], "validFrom": "2026-12-01"}]))
    assert no_role.status_code == 422, no_role.text
    assert wr.get(code).status_code == 404


def test_valid_to_cannot_be_before_valid_from(wr):  # noqa: F811
    """
    @tc TC-ADM01-003-V04
    @story US-ADM01-003
    @ac AC-US003-03
    @subtask ST-ADM01-003-BE-04
    In plain words: a valid-to date before the valid-from date is refused with 422 on the field of that company row; a valid-to on the same day is allowed.
    """
    bad = wr.create(wr.body(companies=[{"companyCode": "IPL", "roleIds": [wr.role], "validFrom": "2026-12-10", "validTo": "2026-12-01"}]))
    assert bad.status_code == 422 and "companies.0.validTo" in _fields(bad), bad.text
    same_day = wr.create(wr.body(companies=[{"companyCode": "IPL", "roleIds": [wr.role], "validFrom": "2026-12-10", "validTo": "2026-12-10"}]))
    assert same_day.status_code == 201, same_day.text


def test_report_viewer_can_be_added_to_a_user_with_a_business_role(ra, made, db):  # noqa: F811
    """
    @tc TC-ADM01-011-E02
    @story US-ADM01-011
    @ac AC-US011-03
    @subtask ST-ADM01-011-BE-03
    In plain words: the standard Report Viewer role is given to a user who already holds a business role (FR-043.4); the user then holds both.
    """
    business, _ = made.role({"users.view": "OWN"})
    user_id, code = made.user(business)
    viewer = str(db.run("SELECT id FROM roles WHERE code = 'REPORT_VIEWER'")[0][0])
    res = ra.assign(viewer, [code])
    assert res.status_code == 200 and res.json()["data"] == {"assigned": 1}, res.text
    held = {str(r[0]) for r in db.run("SELECT role_id FROM user_company_roles WHERE user_id = CAST(:u AS uuid)", u=user_id)}
    assert held == {business, viewer}
    db.run("DELETE FROM user_company_roles WHERE user_id = CAST(:u AS uuid) AND role_id = CAST(:r AS uuid)", u=user_id, r=viewer)
