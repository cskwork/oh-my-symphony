"""The scripted demo agent: an Agent Client Protocol server on stdio.

Run by the orchestrator as `python -m symphony.demo.agent` inside a ticket
worktree. It edits files, runs the sample test suite, and moves its ticket the
way a real agent would, but every step comes from `scenario.plan_turn`.

    SYMPHONY_DEMO_LANG           en (default) or ko
    SYMPHONY_DEMO_STEP_SECONDS   pause after each activity line (default 2)
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
import time
from pathlib import Path
from typing import Any, Callable

from ..trackers.file import FileBoardTracker, parse_ticket_file
from ..workflow import TrackerConfig
from .scenario import Turn, plan_turn
from .texts import TEXTS

DEFAULT_STEP_SECONDS = 2.0


def _step_seconds() -> float:
    try:
        return max(0.0, float(os.environ["SYMPHONY_DEMO_STEP_SECONDS"]))
    except (KeyError, ValueError):
        return DEFAULT_STEP_SECONDS


def _language() -> str:
    lang = os.environ.get("SYMPHONY_DEMO_LANG", "en")
    return lang if lang in TEXTS else "en"


def run_turn(workspace: Path, say: Callable[[str], None], lang: str) -> str:
    """Do one scripted turn in *workspace* and return the closing message."""
    identifier = workspace.name
    board = (workspace / "kanban").resolve()
    ticket_path = board / f"{identifier}.md"
    if not ticket_path.is_file():
        return TEXTS[lang]["chat_unavailable"]
    front, body = parse_ticket_file(ticket_path)
    state = str(front.get("state") or "")
    turn = plan_turn(identifier, str(front.get("title") or ""), state, body, lang)
    if turn is None:
        return TEXTS[lang]["nothing"].format(id=identifier, state=state)
    for line in turn.activity:
        say(line)
    sections = _apply(workspace, identifier, turn, lang)
    with FileBoardTracker(_board_config(board)) as tracker:
        # Re-read: a person may have edited the ticket while the turn ran.
        _, latest = parse_ticket_file(board / f"{identifier}.md")
        tracker.update_fields(
            identifier,
            description=f"{latest.rstrip()}\n\n{sections}",
            state=turn.next_state,
        )
    return TEXTS[lang]["turn_done"].format(id=identifier, state=turn.next_state)


def _apply(workspace: Path, identifier: str, turn: Turn, lang: str) -> str:
    """Write the turn's files; return its ticket sections with real results."""
    for relative, content in turn.files.items():
        path = workspace / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")
    if not turn.run_tests:
        return turn.sections
    done = subprocess.run(
        [sys.executable, "-m", "unittest", "discover", "-s", "tests", "-v"],
        cwd=workspace,
        capture_output=True,
        text=True,
        stdin=subprocess.DEVNULL,
        timeout=60,
    )
    log = done.stdout + done.stderr
    for relative in (f"docs/{identifier}/qa", ".symphony-artifacts"):
        (workspace / relative).mkdir(parents=True, exist_ok=True)
        (workspace / relative / "unittest.log").write_text(log, encoding="utf-8")
    text = TEXTS[lang]
    if done.returncode == 0:
        return turn.sections.format(result=text["passed"], verdict="pass")
    return turn.sections.format(
        result=text["failed"].format(code=done.returncode), verdict="fail"
    )


def _board_config(board: Path) -> TrackerConfig:
    return TrackerConfig(
        kind="file",
        endpoint="",
        api_key="",
        project_slug="",
        active_states=("Todo", "In Progress", "Verify", "Document"),
        terminal_states=("Human Review", "Done", "Blocked", "Archive"),
        board_root=board,
    )


def _send(payload: dict[str, Any]) -> None:
    sys.stdout.write(json.dumps({"jsonrpc": "2.0", **payload}, ensure_ascii=False) + "\n")
    sys.stdout.flush()


def _handle(method: str, params: dict[str, Any], session: dict[str, Any]) -> dict[str, Any]:
    if method == "initialize":
        return {"protocolVersion": 1, "agentCapabilities": {}}
    if method == "session/new":
        session["cwd"] = Path(params["cwd"])
        return {"sessionId": f"demo-{os.getpid()}"}
    if method != "session/prompt":
        return {}

    def update(kind: str, **fields: Any) -> None:
        _send(
            {
                "method": "session/update",
                "params": {
                    "sessionId": params.get("sessionId"),
                    "update": {"sessionUpdate": kind, **fields},
                },
            }
        )

    def say(line: str) -> None:
        update("agent_message_chunk", content={"type": "text", "text": f"{line}.\n"})
        time.sleep(_step_seconds())

    closing = run_turn(session["cwd"], say, _language())
    update("agent_message_chunk", content={"type": "text", "text": closing})
    return {"stopReason": "end_turn"}


def main() -> int:
    session: dict[str, Any] = {}
    for line in sys.stdin:
        try:
            message = json.loads(line)
        except json.JSONDecodeError:
            continue
        if not isinstance(message, dict) or "id" not in message:
            continue
        try:
            reply = {"result": _handle(message.get("method", ""), message.get("params") or {}, session)}
        except Exception as exc:  # reported to Symphony as a failed turn
            reply = {"error": {"code": -32603, "message": f"{type(exc).__name__}: {exc}"}}
        _send({"id": message["id"], **reply})
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except KeyboardInterrupt:
        sys.exit(0)
