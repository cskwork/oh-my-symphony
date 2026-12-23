"""What a person needs to judge a ticket: the question, the checks, the files.

Pure functions over text and rows other modules already read, so the web API
stays a thin layer and the rules are testable without Git or a server.
"""

from __future__ import annotations

import json
import re
from typing import Any, Iterable

_HANDOFF_RE = re.compile(r"^##\s+Human Review\s*$", re.IGNORECASE | re.MULTILINE)
_NEXT_SECTION_RE = re.compile(r"^##\s", re.MULTILINE)
# The section exists to say this, so repeating it as a heading adds nothing.
_LEADING_HEADING_RE = re.compile(r"\A###\s+Intervention Required\s*\n+", re.IGNORECASE)


def handoff_note(body: str | None) -> str:
    """Text of the ticket's latest `## Human Review` section, or ""."""
    matches = list(_HANDOFF_RE.finditer(body or ""))
    if not matches:
        return ""
    rest = (body or "")[matches[-1].end() :]
    end = _NEXT_SECTION_RE.search(rest)
    section = (rest[: end.start()] if end else rest).strip()
    return _LEADING_HEADING_RE.sub("", section).strip()


def parse_verify_trace(lines: Iterable[str]) -> list[dict[str, Any]]:
    """Readable rows of a `.symphony/traces/<ID>.jsonl` file, in order."""
    rows: list[dict[str, Any]] = []
    for line in lines:
        try:
            row = json.loads(line)
        except ValueError:
            continue  # a torn last line after a crash
        if isinstance(row, dict) and isinstance(row.get("command"), str):
            rows.append(row)
    return rows


def latest_checks(rows: Iterable[dict[str, Any]]) -> list[dict[str, Any]]:
    """The last result of each verify command, plus how often it failed before.

    Symphony ran these commands itself, so they are evidence the agent cannot
    write.
    """
    checks: dict[tuple[str, str], dict[str, Any]] = {}
    for row in rows:
        key = (str(row.get("from") or ""), row["command"])
        previous = checks.pop(key, None)
        failed_before = 0
        if previous is not None:
            failed_before = previous["failed_before"] + (not previous["passed"])
        checks[key] = {
            "lane": key[0],
            "command": key[1],
            "passed": row.get("passed") is True,
            "timed_out": row.get("timed_out") is True,
            "exit_code": row.get("exit_code"),
            "duration_ms": row.get("duration_ms"),
            "at": row.get("ts"),
            "failed_before": failed_before,
        }
    return list(checks.values())


def order_changed_files(
    files: Iterable[dict[str, Any]], identifier: str
) -> list[dict[str, Any]]:
    """Code first, then documents, then the ticket's own evidence folder."""
    evidence = f"docs/{identifier}/"
    return sorted(
        ({**row, "evidence": str(row["path"]).startswith(evidence)} for row in files),
        key=lambda row: (
            row["evidence"],
            row["path"].startswith("docs/"),
            row["path"],
        ),
    )
