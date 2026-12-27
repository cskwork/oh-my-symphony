"""`symphony demo`: the scripted agent, its project, and one full run."""

from __future__ import annotations

import json
import os
import re
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

import pytest

from symphony import runtime_safety
from symphony.cli.demo import moved_lines, ticket_states
from symphony.demo import is_demo_board
from symphony.demo.project import DemoError, open_or_create
from symphony.demo.scenario import plan_turn
from symphony.demo.texts import SPECS, TEXTS
from symphony.workflow import WorkflowState

LANES = {"Todo", "In Progress", "Verify", "Document", "Human Review", "Done"}


# -- the script ---------------------------------------------------------------


@pytest.mark.parametrize("lang", sorted(TEXTS))
def test_every_sample_ticket_reaches_an_end(lang: str) -> None:
    for identifier, spec in SPECS.items():
        state = "Todo"
        for _ in range(4):
            turn = plan_turn(identifier, "Title {braces}", state, "", lang)
            assert turn is not None and turn.next_state in LANES
            state = turn.next_state
        assert state == ("Human Review" if spec.needs_review else "Done")
        assert plan_turn(identifier, "t", state, "", lang) is None


def test_a_failed_gate_gets_the_real_fix_once() -> None:
    first = plan_turn("DEMO-2", "t", "In Progress", "")
    assert first is not None and "## Fix" not in first.sections
    body = "## Verify Failure\n\nboom\n"
    fixed = plan_turn("DEMO-2", "t", "In Progress", body)
    assert fixed is not None and "## Fix" in fixed.sections
    broken = {p for p, text in SPECS["DEMO-2"].first_try.items()}
    assert all(first.files[p] != fixed.files[p] for p in broken)


def test_second_review_says_what_happened_to_the_comment() -> None:
    first = plan_turn("DEMO-3", "t", "Document", "", "ko")
    again = plan_turn("DEMO-3", "t", "Document", "## Review feedback\n\n7일\n", "ko")
    assert first is not None and again is not None
    assert "작성하신 의견을 티켓에 저장했습니다" not in first.sections
    assert "작성하신 의견을 티켓에 저장했습니다" in again.sections
    assert "30일" in again.sections


def test_review_feedback_is_recorded_per_round() -> None:
    body = (
        "## Review feedback\n\nFirst\n\n## Feedback Recorded\n\nok\n\n"
        "## Review feedback\n\nUse 7 days\n"
    )
    turn = plan_turn("DEMO-3", "t", "In Progress", body)
    assert turn is not None
    assert turn.files == {"docs/DEMO-3/work/review-2.md": "Use 7 days\n"}


def test_a_visitor_ticket_ends_with_a_person() -> None:
    turn = plan_turn("TASK-1", "My idea", "In Progress", "")
    assert turn is not None and "requests/TASK-1.md" in turn.files
    last = plan_turn("TASK-1", "My idea", "Document", "")
    assert last is not None and last.next_state == "Human Review"


@pytest.mark.parametrize("lang", sorted(TEXTS))
def test_demo_agent_handles_chat_directory_without_ticket_file(
    tmp_path: Path, lang: str
) -> None:
    from symphony.demo.agent import run_turn

    workflow, created = open_or_create(tmp_path / f"demo-{lang}", lang)
    assert created
    said: list[str] = []
    reply = run_turn(workflow.parent, said.append, lang)
    assert reply == TEXTS[lang]["chat_unavailable"]
    assert said == []


# -- the folder ---------------------------------------------------------------


def test_creates_then_reopens_the_same_board(tmp_path: Path) -> None:
    root = tmp_path / "my demo"
    workflow, created = open_or_create(root, "ko")
    assert created
    cfg, error = WorkflowState(workflow).reload()
    assert error is None and cfg is not None and is_demo_board(cfg)
    ticket = workflow.parent / "kanban" / "DEMO-1.md"
    assert SPECS["DEMO-1"].title["ko"] in ticket.read_text(encoding="utf-8")
    ticket.write_text(ticket.read_text(encoding="utf-8") + "\nkept\n", encoding="utf-8")
    assert open_or_create(root, "en") == (workflow, False)
    assert ticket.read_text(encoding="utf-8").endswith("kept\n")


def test_refuses_folders_it_must_not_touch(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    full = tmp_path / "full"
    full.mkdir()
    (full / "mine.txt").write_text("keep", encoding="utf-8")
    with pytest.raises(DemoError, match="not empty"):
        open_or_create(full, "en")
    assert [p.name for p in full.iterdir()] == ["mine.txt"]
    with pytest.raises(DemoError, match="is a file"):
        open_or_create(full / "mine.txt", "en")
    with pytest.raises(DemoError, match="mine.txt is a file"):
        open_or_create(full / "mine.txt" / "sub", "en")


def test_refuses_the_source_checkout_however_it_is_spelled(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    checkout = tmp_path / "Source"
    checkout.mkdir()
    subprocess.run(["git", "init", "--quiet"], cwd=checkout, check=True)
    old_demo = checkout / "old"
    open_or_create(old_demo, "en")
    monkeypatch.setattr(
        runtime_safety, "protected_source_common_dir", lambda: checkout / ".git"
    )
    spellings = [checkout]
    if (tmp_path / "sOURCE").exists():  # macOS and Windows ignore case
        spellings.append(tmp_path / "sOURCE")
    for spelling in spellings:
        for folder in ("demo", "a/b/demo", "old", "old/project/demo"):
            with pytest.raises(DemoError, match="source checkout"):
                open_or_create(spelling / folder, "en")
    assert sorted(p.name for p in checkout.iterdir()) == [".git", "old"]
    # A folder next to the checkout is fine.
    assert open_or_create(tmp_path / "Source-demo", "en")[1]


# -- the terminal -------------------------------------------------------------


def test_terminal_names_moved_tickets_and_repeats_the_address_for_a_decision(
    tmp_path: Path,
) -> None:
    before = {"DEMO-1": ("Todo", "Search"), "DEMO-3": ("Document", "Trash")}
    now = {
        "DEMO-1": ("Todo", "Search"),
        "DEMO-3": ("Human Review", "Trash"),
        "TASK-1": ("Todo", "Mine"),
    }
    lines = moved_lines(before, now, "http://x/?lang=ko", "ko")
    assert lines[0] == "  DEMO-3  Document -> Human Review  Trash"
    assert lines[1].endswith("http://x/?lang=ko") and len(lines) == 2
    workflow, _ = open_or_create(tmp_path / "d", "en")
    board = workflow.parent / "kanban"
    (board / "BROKEN.md").write_text("---\nstate: [", encoding="utf-8")
    assert ticket_states(board)["DEMO-1"] == ("Todo", SPECS["DEMO-1"].title["en"])


# -- one real run -------------------------------------------------------------


def _get(url: str) -> dict:
    with urllib.request.urlopen(url, timeout=10) as response:
        return json.load(response)


def _wait_for_states(base: str, expected: dict[str, str]) -> dict[str, str]:
    deadline = time.monotonic() + 120
    states: dict[str, str] = {}
    while time.monotonic() < deadline:
        board = _get(f"{base}/api/v1/board")
        states = {i["identifier"]: i["state"] for i in board["issues"]}
        if states == expected and not board.get("live"):
            return states
        time.sleep(0.5)
    return states


def test_demo_runs_every_ticket_and_approval_merges(tmp_path: Path) -> None:
    log = tmp_path / "demo.log"
    env = {**os.environ, "SYMPHONY_DEMO_STEP_SECONDS": "0"}
    env.pop("SYMPHONY_API_TOKEN", None)
    with log.open("w", encoding="utf-8") as out:
        process = subprocess.Popen(
            [sys.executable, "-m", "symphony.cli.main", "demo", "--lang", "ko", "--path", str(tmp_path / "d")],
            stdout=out,
            stderr=subprocess.STDOUT,
            stdin=subprocess.DEVNULL,
            env=env,
        )
    try:
        deadline = time.monotonic() + 60
        match = None
        while match is None and time.monotonic() < deadline:
            assert process.poll() is None, log.read_text(encoding="utf-8")
            match = re.search(r"보드 주소: (\S+)/\?lang=ko", log.read_text(encoding="utf-8"))
            time.sleep(0.2)
        assert match, log.read_text(encoding="utf-8")
        base = match[1]
        review = {"DEMO-1": "Done", "DEMO-2": "Done", "DEMO-3": "Human Review", "DEMO-4": "Done"}
        assert _wait_for_states(base, review) == review, log.read_text(encoding="utf-8")[-4000:]
        assert _get(f"{base}/api/v1/board")["board"]["demo"] is True

        shipped = _get(f"{base}/api/v1/issues/DEMO-2/review")
        assert shipped["checks"][0]["passed"] and shipped["checks"][0]["failed_before"] == 1
        assert shipped["changes"]["merged"] and shipped["changes"]["files"]
        pending = _get(f"{base}/api/v1/issues/DEMO-3/review")
        assert "30일" in pending["handoff"]
        assert pending["changes"]["merged"] is False

        request = urllib.request.Request(
            f"{base}/api/v1/issues/DEMO-3",
            data=b'{"state": "Done"}',
            headers={"Content-Type": "application/json"},
            method="PATCH",
        )
        with urllib.request.urlopen(request, timeout=60) as response:
            assert response.status == 200
        done = dict.fromkeys(review, "Done")
        assert _wait_for_states(base, done) == done
        assert (tmp_path / "d" / "project" / "notes" / "trash.py").is_file()
        assert _get(f"{base}/api/v1/stats?days=7")["totals"]["done"] == 4
        # Opening a ticket used to break the registry read behind it.
        _get(f"{base}/api/v1/issues/DEMO-3")
        assert _get(f"{base}/api/v1/health")["degraded_reasons"] == []
        # The screen stays readable; the details are in the file it names.
        screen = log.read_text(encoding="utf-8")
        assert "level=" not in screen and "Unknown child process" not in screen
        assert len(screen.splitlines()) < 50
        full = (tmp_path / "d" / "demo.log").read_text(encoding="utf-8")
        assert "level=INFO" in full and "level=ERROR" not in full
    finally:
        process.terminate()
        process.wait(timeout=30)
