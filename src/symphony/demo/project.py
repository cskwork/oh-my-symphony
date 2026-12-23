"""Create or reopen the disposable demo project. Never touches host settings."""

from __future__ import annotations

import shlex
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import yaml

from .. import runtime_safety
from ..errors import SymphonyError
from ..trackers.file import FileBoardTracker
from ..workflow import WorkflowState
from . import DEMO_AGENT_KIND, DEMO_AGENT_MODULE, is_demo_board
from .texts import PRODUCT_FILES, SPECS


class DemoError(SymphonyError):
    code = "demo_error"


def open_or_create(path: Path | None, lang: str) -> tuple[Path, bool]:
    """Return `(WORKFLOW.md, created)` for a new or an existing demo folder."""
    if shutil.which("git") is None:
        raise DemoError("the demo needs git on PATH")
    if path is None:
        root = Path(tempfile.mkdtemp(prefix="symphony-demo-")).resolve()
        return _create(root, lang), True
    root = path.expanduser().resolve()
    existing = next(p for p in (root, *root.parents) if p.exists())
    if not existing.is_dir():
        raise DemoError(f"{existing} is a file; choose a folder")
    # Every level, because an older demo in the checkout is a repository itself.
    # The check compares files on disk: macOS also accepts `~/projects` for `~/Projects`.
    if any(
        runtime_safety.workflow_uses_protected_source_repo(p / "WORKFLOW.md")
        for p in (existing, *existing.parents)
    ):
        raise DemoError(f"{root} is inside the Symphony source checkout; choose another folder")
    if root.is_dir() and any(root.iterdir()):
        workflow = root / "project" / "WORKFLOW.md"
        cfg = WorkflowState(workflow).reload()[0] if workflow.is_file() else None
        if cfg is None or not is_demo_board(cfg):
            raise DemoError(f"{root} is not empty and is not a Symphony demo")
        return _as_stored(workflow), False
    root.mkdir(parents=True, exist_ok=True)
    return _create(root, lang), True


def _create(root: Path, lang: str) -> Path:
    project = root / "project"
    for relative, content in {
        **PRODUCT_FILES,
        "WORKFLOW.md": _workflow_text(),
        ".gitignore": "__pycache__/\nkanban/\n.symphony/\n.symphony-artifacts/\nWORKFLOW-PROGRESS.md\n",
    }.items():
        target = project / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(content, encoding="utf-8")
    (project / "kanban").mkdir()
    _git(project, "init", "--quiet")
    _git(project, "symbolic-ref", "HEAD", "refs/heads/main")
    # Local identity, so commits and merges work on a machine without one.
    for key, value in {
        "user.name": "Symphony demo",
        "user.email": "demo@localhost",
        "commit.gpgsign": "false",
    }.items():
        _git(project, "config", key, value)
    _git(project, "add", "-A")
    _git(project, "commit", "--quiet", "--no-verify", "-m", "Notes sample for the Symphony demo")
    workflow = _as_stored(project / "WORKFLOW.md")
    cfg, error = WorkflowState(workflow).reload()
    if cfg is None:
        raise DemoError(f"the demo workflow did not load: {error}")
    with FileBoardTracker(cfg.tracker) as tracker:
        for identifier, spec in SPECS.items():
            tracker.create(
                identifier=identifier,
                title=spec.title[lang],
                description=spec.description[lang],
                priority=spec.priority,
                labels=["demo"],
                blocked_by=list(spec.blocked_by) or None,
            )
    return workflow


def _workflow_text() -> str:
    python = shlex.quote(sys.executable)
    config = {
        "defaults": "standard",
        "tracker": {"kind": "file", "board_root": "./kanban"},
        "polling": {"interval_ms": 1000},
        "workspace": {"root": "../workspaces", "reuse_policy": "refresh"},
        "agent": {
            "kind": DEMO_AGENT_KIND,
            "max_concurrent_agents": 2,
            "auto_merge_push_target": False,
            "profiles": {
                DEMO_AGENT_KIND: {
                    "command": f"{python} -m {DEMO_AGENT_MODULE}",
                    "format": "acp",
                }
            },
        },
        "verify": {
            "commands": {"In Progress": f"{python} -m unittest discover -s tests"}
        },
    }
    front = yaml.safe_dump(config, sort_keys=False, allow_unicode=True, width=1000)
    return f"---\n{front}---\n\nDemo ticket {{{{ issue.identifier }}}}: {{{{ issue.title }}}}.\n"


def _as_stored(workflow: Path) -> Path:
    """Spell the path as the disk does. The worktree hooks compare paths as
    text, and macOS lets a user type `~/projects` for `~/Projects`."""
    return Path(_git(workflow.parent, "rev-parse", "--show-toplevel")) / workflow.name


def _git(cwd: Path, *args: str) -> str:
    done = subprocess.run(
        ["git", *args], cwd=cwd, capture_output=True, text=True, stdin=subprocess.DEVNULL
    )
    if done.returncode != 0:
        raise DemoError(f"git {args[0]} failed: {(done.stderr or done.stdout).strip()}")
    return done.stdout.strip()
