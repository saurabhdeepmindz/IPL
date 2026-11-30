"""
@file           public_routes.py
@module         Security tests
@description    The written list of routes without a guard. In plain words: every route that answers without a sign-in, written down once. A route that is not on this list must refuse a call with no token; a change to the list is reviewed (decision: public-route list to be confirmed by Saurabh).
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-29

@epic           EPIC-SEC-01
@story          US-SEC01-001
@subtask        ST-SEC01-001-BE-01
@lld            LLD-EPIC-SEC-01 v0.2 6
@lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.2.md
@status         built
"""

# (app, method, path), as written by scripts/list-routes.js
PUBLIC: set[tuple[str, str, str]] = {
    # ams-apis: the health check, and the development routes that exist only in the development and test environments
    ("ams-apis", "GET", "/health"),
    # the page-policy notes of the browsers (US-SEC01-018): browsers cannot send a sign-in; the route is limited by size, shape and address
    ("ams-apis", "POST", "/csp-report"),
    ("ams-apis", "POST", "/dev/sign-in"),
    ("ams-apis", "GET", "/dev/whoami"),
    ("ams-apis", "GET", "/dev/probe/open"),
    # auth-apis: the routes of the sign-in page and the password pages
    ("auth-apis", "GET", "/health"),
    ("auth-apis", "GET", "/auth/public-config"),
    ("auth-apis", "POST", "/auth/sign-in"),
    ("auth-apis", "GET", "/auth/sso/start"),
    ("auth-apis", "GET", "/auth/sso/callback"),
    ("auth-apis", "POST", "/auth/refresh"),
    ("auth-apis", "POST", "/auth/sign-out"),
    ("auth-apis", "POST", "/auth/password/forgot"),
    ("auth-apis", "GET", "/auth/password/reset/:token"),
    ("auth-apis", "POST", "/auth/password/reset"),
}
