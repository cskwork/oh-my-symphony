#!/usr/bin/env python3
"""Build the public site: the landing page plus the practice board.

    python scripts/build_site.py OUT_DIR

`docs/` is copied as it is. `OUT_DIR/demo/` is the web board from this checkout
(`src/symphony/web/static`) with `docs/demo/demo-api.js` answering its API calls
in the browser. The sample tickets come from `symphony.demo`, so the practice
board always shows the same version and the same work as `symphony demo`.

Standard library only: the Pages workflow runs it without installing Symphony.
"""

from __future__ import annotations

import difflib
import importlib
import json
import re
import shutil
import subprocess
import sys
import tempfile
import types
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
DEMO_PACKAGE = ROOT / "src" / "symphony" / "demo"
STATIC = ROOT / "src" / "symphony" / "web" / "static"

# Stand-ins that demo-api.js replaces for a ticket the visitor adds.
CUSTOM_ID, CUSTOM_TITLE, ROUND = "@ID@", "@TITLE@", "@N@"

VERIFY_FAILURE = (
    "## Verify Failure\n\n`python -m unittest discover -s tests` exited with 1.\n\n"
    "```\n{output}\n```\n"
)


def _load_demo_package() -> tuple[Any, Any]:
    """Import `texts` and `scenario` without `symphony` and its dependencies."""
    package = types.ModuleType("_symphony_demo")
    package.__path__ = [str(DEMO_PACKAGE)]
    sys.modules[package.__name__] = package
    return (
        importlib.import_module("_symphony_demo.texts"),
        importlib.import_module("_symphony_demo.scenario"),
    )


def _run_tests(files: dict[str, str]) -> tuple[int, str]:
    """Run the sample suite for real, so the shown test log is not invented."""
    with tempfile.TemporaryDirectory(prefix="symphony-site-") as folder:
        for relative, content in files.items():
            path = Path(folder) / relative
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(content, encoding="utf-8")
        done = subprocess.run(
            [sys.executable, "-m", "unittest", "discover", "-s", "tests", "-v"],
            cwd=folder,
            capture_output=True,
            text=True,
            timeout=60,
        )
    return done.returncode, re.sub(r"in \d+\.\d+s", "in 0.001s", done.stdout + done.stderr)


def _patch(before: dict[str, str], after: dict[str, str], prefix: str) -> tuple[str, list[dict]]:
    """A git-style patch and its changed-file rows, product files first."""
    evidence = f"docs/{prefix}/"
    paths = [p for p in after if before.get(p) != after[p]]
    paths.sort(key=lambda p: (p.startswith(evidence), p.startswith("docs/"), p))
    chunks, rows = [], []
    for path in paths:
        old = before.get(path)
        lines = list(
            difflib.unified_diff(
                (old or "").splitlines(),
                after[path].splitlines(),
                "/dev/null" if old is None else f"a/{path}",
                f"b/{path}",
                lineterm="",
            )
        )
        head = [f"diff --git a/{path} b/{path}"]
        if old is None:
            head.append("new file mode 100644")
        chunks.append("\n".join(head + lines))
        body = lines[2:]
        rows.append(
            {
                "path": path,
                "insertions": sum(line.startswith("+") for line in body),
                "deletions": sum(line.startswith("-") for line in body),
                "binary": False,
                "evidence": path.startswith(evidence),
            }
        )
    return "\n".join(chunks) + "\n", rows


def _ticket(texts: Any, scenario: Any, identifier: str, lang: str, base: dict[str, str]) -> dict:
    """Play one ticket through every lane and record what each turn adds."""
    spec = texts.SPECS.get(identifier)
    copy = texts.TEXTS[lang]
    title = spec.title[lang] if spec else CUSTOM_TITLE
    files = dict(base)
    turns: dict[str, dict] = {}

    def play(key: str, state: str, body: str) -> Any:
        turn = scenario.plan_turn(identifier, title, state, body, lang)
        files.update(turn.files)
        turns[key] = {
            "steps": list(turn.activity),
            "next": turn.next_state,
            "sections": turn.sections,
        }
        return turn

    play("todo", "Todo", "")
    play("build", "In Progress", "")
    code, output = _run_tests(files)
    if code:  # the first attempt ships a real bug
        tail = [line for line in output.splitlines() if line.startswith(("FAIL", "AssertionError"))]
        failure = VERIFY_FAILURE.format(output="\n".join(tail))
        turns["build"]["failure"] = failure
        play("fix", "In Progress", failure)
        code, output = _run_tests(files)
    assert code == 0, f"{identifier}: the sample tests must pass\n{output}"
    play("verify", "Verify", "")
    turns["verify"]["sections"] = turns["verify"]["sections"].format(
        result=copy["passed"], verdict="pass"
    )
    files[f"docs/{identifier}/qa/unittest.log"] = output
    play("document", "Document", "")
    play("document_again", "Document", scenario.REVIEW_FEEDBACK)
    turns["feedback"] = {
        "steps": list(copy["feedback_steps"]),
        "next": "Verify",
        "sections": copy["feedback"].format(id=identifier, n=ROUND),
    }
    patch, rows = _patch(base, files, identifier)
    base.update({p: c for p, c in files.items() if spec and not spec.needs_review})
    return {
        "title": title,
        "description": spec.description[lang] if spec else "",
        "turns": turns,
        "patch": patch,
        "files": rows,
    }


def build_scenario() -> dict[str, Any]:
    texts, scenario = _load_demo_package()
    langs = sorted(texts.TEXTS)
    tickets: dict[str, dict] = {}
    for lang in langs:
        base = dict(texts.PRODUCT_FILES)
        for identifier in [*texts.SPECS, CUSTOM_ID]:
            spec = texts.SPECS.get(identifier)
            row = tickets.setdefault(
                identifier,
                {
                    "priority": spec.priority if spec else None,
                    "blocked_by": list(spec.blocked_by) if spec else [],
                    "copy": {},
                },
            )
            row["copy"][lang] = _ticket(texts, scenario, identifier, lang, base)
    return {
        "tickets": tickets,
        "turnDone": {lang: texts.TEXTS[lang]["turn_done"] for lang in langs},
        "custom": {"id": CUSTOM_ID, "title": CUSTOM_TITLE, "round": ROUND},
    }


def build_demo_page(html: str) -> str:
    """The board's own page with relative assets and the in-browser API."""
    page = html.replace('"/static/', '"static/')
    marker = '  <script src="static/i18n.js" defer></script>\n'
    assert page.count(marker) == 1, "index.html no longer loads i18n.js as expected"
    head = (
        '  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' '
        "viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%230B0E14'/%3E%3Cpath "
        "d='M16 8 25 24H7z' fill='%23FFB454'/%3E%3C/svg%3E\" />\n"
        '  <meta name="robots" content="noindex" />\n'
        "</head>"
    )
    page = page.replace("</head>", head, 1)
    return page.replace(
        marker,
        '  <script src="scenario.js" defer></script>\n'
        '  <script src="demo-api.js" defer></script>\n' + marker,
    )


def build(out: Path) -> None:
    if out.exists():
        if any(out.iterdir()) and not (out / "demo" / "scenario.js").is_file():
            raise SystemExit(f"{out} is not empty and is not an earlier site build")
        shutil.rmtree(out)
    shutil.copytree(ROOT / "docs", out)
    demo = out / "demo"
    shutil.copytree(STATIC, demo / "static")
    # `demo/static/index.html` is the installed board's page, not a public one.
    (demo / "static" / "index.html").unlink()
    page = (STATIC / "index.html").read_text(encoding="utf-8")
    (demo / "index.html").write_text(build_demo_page(page), encoding="utf-8")
    data = json.dumps(build_scenario(), ensure_ascii=False, separators=(",", ":"))
    (demo / "scenario.js").write_text(f"window.SYMPHONY_DEMO={data};\n", encoding="utf-8")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    build(Path(sys.argv[1]).resolve())
    print(f"site built in {sys.argv[1]}")
