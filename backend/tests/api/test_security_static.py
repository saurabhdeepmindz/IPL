"""
@file           test_security_static.py
@module         Security tests
@description    Static security rule of story US-SEC01-002. In plain words: no query is built from text: the unsafe raw-query calls of Prisma are not used anywhere in the code, and the raw calls that exist are tagged templates (parameters, not joined text). Semgrep, in the gate, is the second line.
@author         Deepmindz AMS team
@version        0.1.0
@since          2026-11-29

@epic           EPIC-SEC-01
@story          US-SEC01-002
@subtask        ST-SEC01-002-BE-05
@lld            LLD-EPIC-SEC-01 v0.2 6
@lld-file       docs/modules/SEC/lld/EPIC-SEC-01/LLD-EPIC-SEC-01-Security-Baseline-v0.2.md
@status         built
"""

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
FILES = [p for d in ("apps", "libs") for p in (ROOT / d).rglob("*.ts") if not p.name.endswith(".spec.ts") and "node_modules" not in p.parts and "generated" not in p.parts]


def test_tc_sec01_002_s05():
    """@tc TC-SEC01-002-S05
    @story US-SEC01-002
    @ac AC-SEC-PLT-12
    @subtask ST-SEC01-002-BE-05
    In plain words: no code calls the unsafe raw-query functions, and every raw query is a tagged template.
    """
    assert FILES, "no source files found"
    unsafe = [str(p.relative_to(ROOT)) for p in FILES if re.search(r"\$(queryRawUnsafe|executeRawUnsafe)", p.read_text(encoding="utf-8"))]
    assert unsafe == [], f"unsafe raw queries in: {unsafe}"
    plain = []
    for p in FILES:
        for m in re.finditer(r"\$(queryRaw|executeRaw)\s*\(", p.read_text(encoding="utf-8")):
            plain.append(f"{p.relative_to(ROOT)}: {m.group(0)}")
    assert plain == [], f"raw queries written as a function call instead of a tagged template: {plain}"
