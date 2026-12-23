"""The evidence shown next to Approve: question, checks, changed files."""

from __future__ import annotations

import json

from symphony.review import (
    handoff_note,
    latest_checks,
    order_changed_files,
    parse_verify_trace,
)


def test_handoff_note_is_the_latest_section_without_its_fixed_heading() -> None:
    body = (
        "Intro\n\n## Human Review\n\nOld question?\n\n## Fix\n\nDone.\n\n"
        "## Human Review\n\n### Intervention Required\n\nNew question?\n\n"
        "### Options\n\n- A\n\n## Review feedback\n\nlater"
    )
    assert handoff_note(body) == "New question?\n\n### Options\n\n- A"
    assert handoff_note("## Human Reviewer\n\nno") == ""
    assert handoff_note(None) == ""


def _row(command: str, passed: bool, lane: str = "in progress", **extra: object) -> str:
    return json.dumps({"from": lane, "command": command, "passed": passed, **extra})


def test_latest_checks_keeps_the_last_result_and_counts_failures() -> None:
    lines = [
        _row("pytest", False, exit_code=1),
        "{torn",
        "[]",
        '{"command": 3}',
        _row("lint", True, exit_code=0),
        _row("pytest", False, timed_out=True, exit_code=None),
        _row("pytest", True, exit_code=0, duration_ms=12),
    ]
    checks = latest_checks(parse_verify_trace(lines))
    assert [(c["command"], c["passed"], c["failed_before"]) for c in checks] == [
        ("lint", True, 0),
        ("pytest", True, 2),
    ]
    assert checks[1]["duration_ms"] == 12
    assert checks[1]["timed_out"] is False


def test_a_check_only_passes_on_a_real_true() -> None:
    rows = parse_verify_trace(['{"command": "x", "passed": "yes"}'])
    assert latest_checks(rows)[0]["passed"] is False


def test_changed_files_put_code_first_and_own_evidence_last() -> None:
    files = [{"path": p} for p in ("docs/A-1/qa.log", "docs/guide.md", "z.py", "docs/A-10/x")]
    ordered = order_changed_files(files, "A-1")
    assert [f["path"] for f in ordered] == ["z.py", "docs/A-10/x", "docs/guide.md", "docs/A-1/qa.log"]
    assert [f["evidence"] for f in ordered] == [False, False, False, True]
