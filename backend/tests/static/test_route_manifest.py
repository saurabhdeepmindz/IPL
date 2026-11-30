"""
@file           test_route_manifest.py
@module         Security tests, static
@description    Route manifest check (PA-04, DEF-SEC-002). In plain words: every route that takes an identifier in its path is listed in route_company_scope.json with the test that proves its company limit or the reason that none applies; a new route that is not listed fails here, and a listed test must exist.
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-30
@status         built

@defect         DEF-SEC-002
"""
import json
import re
import sys
from pathlib import Path

API = Path(__file__).resolve().parents[1] / "api"
sys.path.insert(0, str(API))

import rbac_routes  # noqa: E402


def _template(route) -> str:
    path = route.path.replace(rbac_routes.UNKNOWN_USER, "{code}").replace(rbac_routes.UNKNOWN_ROLE, "{id}")
    return f"{route.method} {path}"


class TestRouteManifest:
    """Route manifest. @rtm epics: none (platform)"""

    def test_every_route_with_an_identifier_is_in_the_manifest(self):
        """@tc TC-SEC01-001-S05 @story US-SEC01-001 @ac AC-SEC-PLT-02 @defect DEF-SEC-002
        In plain words: each route with an identifier in the path has a test or a reason in the manifest."""
        manifest = json.loads((API / "route_company_scope.json").read_text(encoding="utf-8"))["routes"]
        with_id = [_template(r) for r in rbac_routes.ROUTES if "{" in _template(r)]
        assert len(with_id) >= 10, "the route list has fewer identifier routes than expected"
        missing = [r for r in with_id if r not in manifest]
        assert missing == [], f"routes with an identifier that have no company-scope entry: {missing}"

    def test_manifest_entries_are_real(self):
        """@tc TC-SEC01-001-S06 @story US-SEC01-001 @ac AC-SEC-PLT-02 @defect DEF-SEC-002
        In plain words: every test named in the manifest exists in tests/api, and every entry has a test or a reason."""
        manifest = json.loads((API / "route_company_scope.json").read_text(encoding="utf-8"))["routes"]
        sources = "\n".join(p.read_text(encoding="utf-8", errors="replace") for p in API.glob("test_*.py"))
        for route, entry in manifest.items():
            assert entry.get("test") or entry.get("reason"), f"{route} has neither a test nor a reason"
            if entry.get("test"):
                assert re.search(rf"def {entry['test']}\(", sources), f"{route}: the test {entry['test']} does not exist"

    def test_every_identifier_route_names_its_pipe(self):
        """@tc TC-SEC01-002-S11 @story US-SEC01-002 @ac AC-SEC-PLT-11 @defect DEF-SEC-005
        In plain words: each route with an identifier in the path names the pipe that checks it, and that pipe is used in a controller (a path identifier never reaches a service unchecked)."""
        manifest = json.loads((API / "route_company_scope.json").read_text(encoding="utf-8"))["routes"]
        controllers = chr(10).join(p.read_text(encoding="utf-8", errors="replace") for p in (API.parents[1] / "apps").rglob("*.controller.ts"))
        for route, entry in manifest.items():
            assert entry.get("pipe"), f"{route} does not name the pipe that checks its identifier"
            assert re.search(rf"@Param\('[A-Za-z]+', {entry['pipe']}\)", controllers), f"{route}: the pipe {entry['pipe']} is not used in a controller"
