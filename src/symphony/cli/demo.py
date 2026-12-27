"""`symphony demo`: try the whole loop without an agent CLI or an account."""

from __future__ import annotations

import argparse
import asyncio
import os
import sys
from pathlib import Path

from .. import i18n
from ..demo.project import DemoError, open_or_create
from ..demo.texts import CONSOLE
from ..logging import get_logger
from ..trackers.file import parse_ticket_file

_WATCH_SECONDS = 0.5


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(
        prog="symphony demo",
        description=(
            "Create a small sample project and run Symphony on it with a scripted "
            "agent. Worktrees, tests, the verify gate, and merges are real; no "
            "agent CLI, account, or model call is needed."
        ),
    )
    parser.add_argument(
        "--path",
        type=Path,
        default=None,
        help="folder for the demo (default: a new temporary folder); an existing demo is reopened",
    )
    parser.add_argument(
        "--port", type=int, default=0, help="web board port (default: any free port)"
    )
    parser.add_argument(
        "--lang", choices=("en", "ko"), default=None, help="language of the tickets and the board"
    )
    parser.add_argument("--tui", action="store_true", help="also open the terminal board")
    parser.add_argument(
        "--verbose", action="store_true", help="print the full log here instead of to a file"
    )
    args = parser.parse_args(argv)
    if not 0 <= args.port <= 65535:
        parser.error("--port must be between 0 and 65535")

    lang = args.lang or i18n.resolve_language("en")
    lang = lang if lang in CONSOLE else "en"
    try:
        workflow, created = open_or_create(args.path, lang)
    except (DemoError, OSError) as exc:
        message = exc.message if isinstance(exc, DemoError) else str(exc)
        print(f"symphony demo: {message}", file=sys.stderr)
        return 2

    root = workflow.parent.parent
    text = CONSOLE[lang]
    _say(text["created" if created else "reopened"].format(root=root))
    os.environ["SYMPHONY_DEMO_LANG"] = lang
    # The sample has no dependencies, so skip the per-worktree venv install.
    os.environ["SYMPHONY_WORKTREE_VENV"] = "0"

    from .main import _build_parser, _run

    run_args = [str(workflow), "--port", str(args.port), "--no-progress-md", "--no-keep-awake"]
    if args.tui:
        run_args.append("--tui")

    async def serve() -> int:
        # The screen keeps the address and one line per moved ticket. Everything
        # else is for whoever debugs the demo.
        narrator: asyncio.Task[None] | None = None

        def ready(url: str) -> None:
            nonlocal narrator
            address = f"{url}/?lang={lang}"
            _say(text["ready"].format(url=address))
            if not args.verbose:
                _say(text["log"].format(path=root / "demo.log"))
            _say(text["stop"])
            if not args.tui:
                narrator = asyncio.create_task(_narrate(workflow.parent / "kanban", address, lang))

        try:
            return await _run(_build_parser().parse_args(run_args), on_board_ready=ready)
        finally:
            if narrator is not None:
                narrator.cancel()

    try:
        if args.verbose:
            return asyncio.run(serve())
        with (root / "demo.log").open("a", encoding="utf-8") as log:
            get_logger().set_stream(log)
            try:
                return asyncio.run(serve())
            finally:
                get_logger().set_stream(sys.stderr)
    except KeyboardInterrupt:
        return 130


def _say(line: str) -> None:
    print(line, file=sys.stderr, flush=True)


def ticket_states(board: Path) -> dict[str, tuple[str, str]]:
    """`{identifier: (state, title)}` of every ticket file on the board."""
    found: dict[str, tuple[str, str]] = {}
    for path in sorted(board.glob("*.md")):
        try:
            front, _ = parse_ticket_file(path)
        except Exception:  # half-written by the agent; the next look reads it
            continue
        found[path.stem] = (str(front.get("state") or ""), str(front.get("title") or ""))
    return found


def moved_lines(
    before: dict[str, tuple[str, str]],
    now: dict[str, tuple[str, str]],
    address: str,
    lang: str,
) -> list[str]:
    """One line per ticket that moved, plus the address when a person is needed."""
    lines = []
    for identifier, (state, title) in now.items():
        old = before.get(identifier)
        if old is None or old[0] == state:
            continue
        moved = f"{old[0]} -> {state}"
        lines.append(f"  {identifier}  {moved:<24}  {title}")
        if state == "Human Review":
            lines.append("  " + CONSOLE[lang]["review"].format(id=identifier, url=address))
    return lines


async def _narrate(board: Path, address: str, lang: str) -> None:
    before = await asyncio.to_thread(ticket_states, board)
    while True:
        await asyncio.sleep(_WATCH_SECONDS)
        now = await asyncio.to_thread(ticket_states, board)
        for line in moved_lines(before, now, address, lang):
            _say(line)
        before = {**before, **now}
