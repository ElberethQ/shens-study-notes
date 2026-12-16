#!/usr/bin/env python3
"""Static validation for generated HTML handouts.

Usage: python validate_handout.py <html-file>

Checks structure counts, quiz/hint/answer parity, formula delimiters,
duplicate CSS injection, and toggle handlers.
"""
import re
import sys
from pathlib import Path

def main():
    if len(sys.argv) < 2:
        print("Usage: python validate_handout.py <html-file>")
        return 2
    p = Path(sys.argv[1])
    if not p.exists():
        print("File not found:", p)
        return 2
    s = p.read_text(encoding="utf-8")
    checks = []
    def chk(name, ok, detail=""):
        checks.append((name, bool(ok), detail))

    chk("doctype", s.startswith("<!DOCTYPE html>"))
    chk("html closed", s.count("</html>") == 1, "count=" + str(s.count("</html>")))
    chk("sections balanced", s.count("<section") == s.count("</section>"),
        f"{s.count('<section')}/{s.count('</section>')}")

    quiz = s.count('class="q"')
    hint_blocks = s.count('class="qhint"')
    ans_blocks = s.count('class="qans"')
    hint_btn = s.count("toggleHint(this)")
    ans_btn = s.count("toggleAns(this)")
    chk("quiz cards > 0", quiz > 0, "count=" + str(quiz))
    chk("quiz = hint blocks", quiz == hint_blocks, f"{quiz}/{hint_blocks}")
    chk("quiz = answer blocks", quiz == ans_blocks, f"{quiz}/{ans_blocks}")
    chk("quiz = hint buttons", quiz == hint_btn, f"{quiz}/{hint_btn}")
    chk("quiz = answer buttons", quiz == ans_btn, f"{quiz}/{ans_btn}")

    chk("toggleHint defined", s.count("function toggleHint") == 1)
    chk("toggleAns defined", s.count("function toggleAns") == 1)

    chk("svg formulas present", s.count('class="MathJax"') > 0,
        "count=" + str(s.count('class="MathJax"')))
    chk("no raw formula delimiters", "\\(" not in s and "\\[" not in s)
    chk("CSS injected once", s.count('mjx-container[jax="SVG"]{vertical-align:middle}') <= 1)

    body = s.split("<body", 1)[1] if "<body" in s else s
    # 裸小于号出现在 TeX 中的常见迹象
    raw_lt = len(re.findall(r"\\[a-zA-Z]+\s*<", body))
    chk("no suspicious raw '<' in TeX", raw_lt == 0, "count=" + str(raw_lt))

    failed = 0
    for name, ok, detail in checks:
        print(("PASS  " if ok else "FAIL  ") + name + ("  " + detail if detail else ""))
        if not ok:
            failed += 1
    print("\n%d/%d checks passed" % (len(checks) - failed, len(checks)))
    return 0 if failed == 0 else 1

if __name__ == "__main__":
    sys.exit(main())
