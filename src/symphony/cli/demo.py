"""`symphony demo`: try the whole loop without an agent CLI or an account."""

from __future__ import annotations

import argparse
import asyncio
import os
import sys
from pathlib import Path

from .. import i18n
from ..demo.project import DemoError, open_or_create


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
    parser.add_argument("--lang", choices=("en", "ko"), default=None, help="ticket language")
    parser.add_argument("--tui", action="store_true", help="also open the terminal board")
    args = parser.parse_args(argv)
    if not 0 <= args.port <= 65535:
        parser.error("--port must be between 0 and 65535")

    lang = args.lang or i18n.resolve_language("en")
    try:
        workflow, created = open_or_create(args.path, lang)
    except (DemoError, OSError) as exc:
        message = exc.message if isinstance(exc, DemoError) else str(exc)
        print(f"symphony demo: {message}", file=sys.stderr)
        return 2

    print(
        f"symphony demo: {'created' if created else 'reopened'} {workflow.parent.parent}\n"
        "The agent follows a fixed script. No model is called.\n"
        "Press Ctrl-C to stop. Delete the folder when you are done.",
        file=sys.stderr,
        flush=True,
    )
    if lang == "ko":
        print("Add /?lang=ko to the board address for the Korean interface.", file=sys.stderr)
    os.environ["SYMPHONY_DEMO_LANG"] = lang
    # The sample has no dependencies, so skip the per-worktree venv install.
    os.environ["SYMPHONY_WORKTREE_VENV"] = "0"

    from .main import _build_parser, _run

    run_args = [str(workflow), "--port", str(args.port), "--no-progress-md", "--no-keep-awake"]
    if args.tui:
        run_args.append("--tui")
    try:
        return asyncio.run(_run(_build_parser().parse_args(run_args)))
    except KeyboardInterrupt:
        return 130
