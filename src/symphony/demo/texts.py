"""Demo tickets, the sample product they change, and the scripted copy."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

PRODUCT_FILES = {
    "README.md": (
        "# Notes\n\n"
        "A tiny Python note store. `symphony demo` created it so its tickets\n"
        "have real code to change. Run the tests with\n"
        "`python -m unittest discover -s tests`.\n"
    ),
    "notes/__init__.py": "",
    "notes/store.py": '''"""Keep notes in memory."""


class NoteStore:
    def __init__(self):
        self._notes = []

    def add(self, text):
        self._notes.append(text)
        return len(self._notes) - 1

    def all(self):
        return list(self._notes)
''',
    "tests/__init__.py": "",
    "tests/test_store.py": '''import unittest

from notes.store import NoteStore


class StoreTest(unittest.TestCase):
    def test_add_returns_the_position(self):
        store = NoteStore()
        self.assertEqual(store.add("buy milk"), 0)
        self.assertEqual(store.all(), ["buy milk"])
''',
}

_SEARCH = {
    "notes/search.py": '''"""Find notes by a word or phrase."""


def search(store, query):
    needle = query.strip().casefold()
    if not needle:
        return []
    return [note for note in store.all() if needle in note.casefold()]
''',
    "tests/test_search.py": '''import unittest

from notes.search import search
from notes.store import NoteStore


class SearchTest(unittest.TestCase):
    def setUp(self):
        self.store = NoteStore()
        for text in ("Buy milk", "Call the bank", "milk the idea"):
            self.store.add(text)

    def test_ignores_case(self):
        self.assertEqual(search(self.store, "MILK"), ["Buy milk", "milk the idea"])

    def test_blank_query_finds_nothing(self):
        self.assertEqual(search(self.store, "  "), [])
''',
}

_STORE_HEAD, _STORE_TAIL = PRODUCT_FILES["notes/store.py"].split(
    "        self._notes.append(text)\n"
)
_REJECT_EMPTY = '            raise ValueError("a note needs some text")\n'
_EMPTY_FIXED = (
    f"{_STORE_HEAD}        if not text.strip():\n{_REJECT_EMPTY}"
    f"        self._notes.append(text)\n{_STORE_TAIL}"
)
_EMPTY_BUGGY = _EMPTY_FIXED.replace("if not text.strip():", 'if text == "":')
_EMPTY_TEST = '''import unittest

from notes.store import NoteStore


class EmptyNoteTest(unittest.TestCase):
    def test_empty_text_is_rejected(self):
        with self.assertRaises(ValueError):
            NoteStore().add("")

    def test_spaces_only_are_rejected(self):
        with self.assertRaises(ValueError):
            NoteStore().add("   ")
'''

_TRASH = {
    "notes/trash.py": '''"""Hold deleted notes so they can be restored."""

KEEP_DAYS = 30


class Trash:
    def __init__(self):
        self._items = []

    def put(self, text, day):
        self._items.append((text, day))

    def restorable(self, today):
        return [text for text, day in self._items if today - day <= KEEP_DAYS]
''',
    "tests/test_trash.py": '''import unittest

from notes.trash import KEEP_DAYS, Trash


class TrashTest(unittest.TestCase):
    def test_a_note_expires_after_the_limit(self):
        trash = Trash()
        trash.put("old plan", day=0)
        self.assertEqual(trash.restorable(today=KEEP_DAYS), ["old plan"])
        self.assertEqual(trash.restorable(today=KEEP_DAYS + 1), [])
''',
}

_STATS = {
    "notes/stats.py": '''"""Count notes. Uses the search module from DEMO-1."""

from notes.search import search


def summary(store, query):
    return {"total": len(store.all()), "matching": len(search(store, query))}
''',
    "tests/test_stats.py": '''import unittest

from notes.stats import summary
from notes.store import NoteStore


class StatsTest(unittest.TestCase):
    def test_counts_all_and_matching_notes(self):
        store = NoteStore()
        store.add("buy milk")
        store.add("call the bank")
        self.assertEqual(summary(store, "milk"), {"total": 2, "matching": 1})
''',
}


@dataclass(frozen=True)
class TicketSpec:
    title: dict[str, str]
    description: dict[str, str]
    summary: dict[str, str]
    steps: dict[str, tuple[str, ...]]
    files: dict[str, str]
    first_try: dict[str, str] = field(default_factory=dict)
    priority: int = 2
    blocked_by: tuple[str, ...] = ()
    needs_review: bool = False
    question: dict[str, str] = field(default_factory=dict)


SPECS: dict[str, TicketSpec] = {
    "DEMO-1": TicketSpec(
        title={"en": "Search notes by word", "ko": "단어로 메모 찾기"},
        description={
            "en": "Find every note that contains a word. Upper and lower case count as the same.",
            "ko": "입력한 단어가 들어 있는 메모를 모두 찾습니다. 대문자와 소문자는 구분하지 않습니다.",
        },
        summary={
            "en": "Added a search function that ignores case.",
            "ko": "대소문자를 구분하지 않는 검색 함수를 추가했습니다.",
        },
        steps={
            "en": ("Reading the note store", "Writing a failing search test", "Writing the search function"),
            "ko": ("메모 저장소 코드를 읽고 있습니다", "검색 테스트를 먼저 작성하고 있습니다", "검색 함수를 작성하고 있습니다"),
        },
        files=_SEARCH,
        priority=1,
    ),
    "DEMO-2": TicketSpec(
        title={"en": "Reject empty notes", "ko": "빈 메모 저장 막기"},
        description={
            "en": (
                "Saving a note with no text must fail with a clear error.\n\n"
                "In this demo the first attempt has a real bug, so you can watch the "
                "verify command send the ticket back."
            ),
            "ko": (
                "내용이 없는 메모를 저장하면 이유를 알 수 있는 오류가 발생해야 합니다.\n\n"
                "이 데모에서는 첫 번째 시도에 실제 버그가 있습니다. 검증 명령이 티켓을 "
                "되돌려 보내는 과정을 확인할 수 있습니다."
            ),
        },
        summary={
            "en": "The store now rejects notes without text.",
            "ko": "저장소가 내용이 없는 메모를 거부합니다.",
        },
        steps={
            "en": ("Reading the note store", "Writing the empty-note tests", "Adding the check to the store"),
            "ko": ("메모 저장소 코드를 읽고 있습니다", "빈 메모 테스트를 작성하고 있습니다", "저장소에 검사 조건을 추가하고 있습니다"),
        },
        files={"notes/store.py": _EMPTY_FIXED, "tests/test_empty_notes.py": _EMPTY_TEST},
        first_try={"notes/store.py": _EMPTY_BUGGY},
    ),
    "DEMO-3": TicketSpec(
        title={"en": "Keep deleted notes for a while", "ko": "삭제한 메모를 일정 기간 보관하기"},
        description={
            "en": "Deleted notes should be restorable for a limited time. A person decides how long.",
            "ko": "삭제한 메모를 정해진 기간 동안 복원할 수 있어야 합니다. 보관 기간은 사람이 결정합니다.",
        },
        summary={
            "en": "Added a trash that keeps deleted notes for 30 days.",
            "ko": "삭제한 메모를 30일 동안 보관하는 휴지통을 추가했습니다.",
        },
        steps={
            "en": ("Reading the note store", "Writing the expiry test", "Writing the trash module"),
            "ko": ("메모 저장소 코드를 읽고 있습니다", "만료 테스트를 작성하고 있습니다", "휴지통 모듈을 작성하고 있습니다"),
        },
        files=_TRASH,
        needs_review=True,
        question={
            "en": "Deleted notes stay for 30 days. Is that the right limit?",
            "ko": "삭제한 메모를 30일 동안 보관합니다. 이 기간으로 확정해도 될까요?",
        },
    ),
    "DEMO-4": TicketSpec(
        title={"en": "Count notes that match a word", "ko": "단어가 들어 있는 메모 수 세기"},
        description={
            "en": "Report the total and the number of matching notes. It reuses the search from DEMO-1, so it starts after DEMO-1 is merged.",
            "ko": "전체 메모 수와 단어가 들어 있는 메모 수를 알려 줍니다. DEMO-1의 검색 기능을 사용하기 때문에 DEMO-1이 병합된 뒤에 시작합니다.",
        },
        summary={
            "en": "Added a summary built on the merged search module.",
            "ko": "병합된 검색 모듈을 사용하는 집계 함수를 추가했습니다.",
        },
        steps={
            "en": ("Checking that search is on main", "Writing the count test", "Writing the summary function"),
            "ko": ("검색 기능이 병합되었는지 확인하고 있습니다", "집계 테스트를 작성하고 있습니다", "집계 함수를 작성하고 있습니다"),
        },
        files=_STATS,
        priority=3,
        blocked_by=("DEMO-1",),
    ),
}


TEXTS: dict[str, dict[str, Any]] = {
    "en": {
        "triage_steps": ("Reading the ticket",),
        "triage": "## Triage\n\nThe ticket is ready to build.\n",
        "build": (
            "## Plan\n\n{summary} The change comes with its own test.\n\n"
            "## Acceptance Tests\n\n- `python -m unittest discover -s tests` passes.\n\n"
            "## Done Signals\n\n- The verify command exits with 0.\n\n"
            "## Implementation\n\n{summary}\n\nFiles: {files}\n\n"
            "## Self-Critique\n\nScripted demo change. Only the listed files were touched.\n"
        ),
        "fix_steps": ("Reading the failed test output", "Fixing the check for spaces-only text"),
        "fix": "## Fix\n\nThe first check missed text made only of spaces. It now trims the text first.\n",
        "feedback_steps": ("Reading your review feedback", "Saving it to the branch"),
        "feedback": (
            "## Feedback Recorded\n\nYour note was saved to `docs/{id}/work/review-{n}.md`. The demo "
            "agent follows a fixed script and does not change the code from it. A real agent would.\n"
        ),
        "feedback_seen": (
            "Your comment is saved with the ticket. This scripted demo agent did not "
            "change the code, so the question is the same."
        ),
        "verify_steps": ("Running the test suite", "Saving the test output"),
        "verify": (
            "## Security Audit\n\nNot audited. This is a scripted change to a local sample.\n\n"
            "## Review\n\nThe diff contains only the files named in Implementation.\n\n"
            "## QA Evidence\n\n`python -m unittest discover -s tests -v` {{result}}\n\n"
            "## AC Scorecard\n\n| Criterion | Result | Evidence |\n| --- | --- | --- |\n"
            "| The test suite passes | {{verdict}} | `qa/unittest.log` |\n\n"
            "## Merge Status\n\nSymphony merges `symphony/{id}` when the ticket reaches Done.\n"
        ),
        "document_steps": ("Writing the change note",),
        "document": (
            "## Wiki Updates\n\n- `docs/changes/{id}.md`\n\n"
            "## As-Is -> To-Be Report\n\n{title}: built, tested, and ready to merge.\n"
        ),
        "review": "\n## Human Review\n\n### Intervention Required\n\n{question}\n\nApprove to merge the work, or request changes to send it back to the agent.\n",
        "change_note": "# {id}: {title}\n\nTest output: `docs/{id}/qa/unittest.log`\n",
        "custom_steps": ("Reading your request", "Saving it to the branch"),
        "custom_summary": (
            "The demo agent follows a fixed script, so it saved your request as a file "
            "instead of writing code. A real agent would build it."
        ),
        "custom_file": "Saved by the scripted demo agent. No code was written for this request.",
        "custom_question": "Your request travelled through every lane. Merge the saved request file?",
        "passed": "exited with 0.",
        "failed": "exited with {code}.",
        "turn_done": "{id} moved to {state}.",
        "nothing": "The script has nothing to do for {id} in {state}.",
        "chat_unavailable": (
            "This is the scripted demo agent — no AI model is connected, so live "
            "repository chat is unavailable here. Review the waiting ticket in Inbox, "
            "add a request there to watch the scripted workflow run, or configure a "
            "real agent CLI (such as codex, claude, gemini, or pi) in WORKFLOW.md "
            "to chat with your codebase."
        ),
    },
    "ko": {
        "triage_steps": ("티켓을 읽고 있습니다",),
        "triage": "## Triage\n\n바로 작업할 수 있는 티켓입니다.\n",
        "build": (
            "## Plan\n\n{summary} 변경 사항을 확인하는 테스트도 함께 작성했습니다.\n\n"
            "## Acceptance Tests\n\n- `python -m unittest discover -s tests` 명령이 통과합니다.\n\n"
            "## Done Signals\n\n- 검증 명령의 종료 코드가 0입니다.\n\n"
            "## Implementation\n\n{summary}\n\n파일: {files}\n\n"
            "## Self-Critique\n\n스크립트로 정해진 데모 변경입니다. 위에 적은 파일만 수정했습니다.\n"
        ),
        "fix_steps": ("실패한 테스트 결과를 읽고 있습니다", "공백만 있는 메모를 막는 조건을 고치고 있습니다"),
        "fix": "## Fix\n\n첫 번째 조건은 공백만 있는 메모를 막지 못했습니다. 이제 앞뒤 공백을 제거한 뒤에 검사합니다.\n",
        "feedback_steps": ("검토 의견을 읽고 있습니다", "검토 의견을 브랜치에 저장하고 있습니다"),
        "feedback": (
            "## Feedback Recorded\n\n작성하신 의견을 `docs/{id}/work/review-{n}.md`에 저장했습니다. 데모 에이전트는 "
            "정해진 스크립트만 따르기 때문에 의견대로 코드를 고치지 않습니다. 실제 에이전트라면 코드를 수정합니다.\n"
        ),
        "feedback_seen": (
            "작성하신 의견을 티켓에 저장했습니다. 데모 에이전트는 정해진 스크립트만 따르기 때문에 "
            "코드를 고치지 않았습니다. 그래서 질문은 그대로입니다."
        ),
        "verify_steps": ("전체 테스트를 실행하고 있습니다", "테스트 결과를 저장하고 있습니다"),
        "verify": (
            "## Security Audit\n\n보안 점검을 수행하지 않았습니다. 로컬 예제 코드에 적용한 스크립트 변경입니다.\n\n"
            "## Review\n\n변경 내용에는 Implementation에 적은 파일만 포함되어 있습니다.\n\n"
            "## QA Evidence\n\n`python -m unittest discover -s tests -v` {{result}}\n\n"
            "## AC Scorecard\n\n| 기준 | 결과 | 근거 |\n| --- | --- | --- |\n"
            "| 전체 테스트가 통과합니다 | {{verdict}} | `qa/unittest.log` |\n\n"
            "## Merge Status\n\n티켓이 Done에 도달하면 Symphony가 `symphony/{id}` 브랜치를 병합합니다.\n"
        ),
        "document_steps": ("변경 기록을 작성하고 있습니다",),
        "document": (
            "## Wiki Updates\n\n- `docs/changes/{id}.md`\n\n"
            "## As-Is -> To-Be Report\n\n{title}: 구현과 테스트를 마쳤고 병합할 수 있습니다.\n"
        ),
        "review": "\n## Human Review\n\n### Intervention Required\n\n{question}\n\n승인하면 변경 내용을 합치고, 변경을 요청하면 에이전트가 다시 작업합니다.\n",
        "change_note": "# {id}: {title}\n\n테스트 결과: `docs/{id}/qa/unittest.log`\n",
        "custom_steps": ("요청을 읽고 있습니다", "요청을 브랜치에 저장하고 있습니다"),
        "custom_summary": (
            "데모 에이전트는 정해진 스크립트만 따르기 때문에 코드를 작성하지 않고 요청을 파일로 "
            "저장했습니다. 실제 에이전트라면 요청한 기능을 구현합니다."
        ),
        "custom_file": "데모 에이전트가 저장한 요청입니다. 이 요청으로 작성한 코드는 없습니다.",
        "custom_question": "요청이 모든 단계를 거쳤습니다. 저장한 요청 파일을 병합할까요?",
        "passed": "명령의 종료 코드는 0입니다.",
        "failed": "명령의 종료 코드는 {code}입니다.",
        "turn_done": "{id} 티켓을 {state} 단계로 옮겼습니다.",
        "nothing": "{state} 단계의 {id} 티켓에는 정해진 작업이 없습니다.",
        "chat_unavailable": (
            "스크립트로 동작하는 데모 에이전트에는 AI 모델이 연결되어 있지 않아 실시간 저장소 "
            "채팅을 사용할 수 없습니다. 인박스에서 대기 중인 티켓을 검토하거나 새 요청을 추가해 "
            "데모 흐름을 체험하고, 실제 채팅을 쓰려면 WORKFLOW.md에 codex·claude·gemini·pi "
            "같은 에이전트 CLI를 설정하세요."
        ),
    },
}


# What `symphony demo` prints in the terminal.
CONSOLE: dict[str, dict[str, str]] = {
    "en": {
        "created": "Symphony demo: created a sample project in {root}",
        "reopened": "Symphony demo: reopened {root}",
        "ready": "\n  Board ready at {url}\n",
        "log": "Full log: {path}",
        "stop": "The agent follows a script and calls no model. Press Ctrl-C to stop, then delete the folder.\n",
        "review": "{id} waits for your decision: {url}",
    },
    "ko": {
        "created": "Symphony 데모: 예제 프로젝트를 만들었습니다. {root}",
        "reopened": "Symphony 데모: 기존 예제 프로젝트를 다시 열었습니다. {root}",
        "ready": "\n  보드 주소: {url}\n",
        "log": "전체 로그: {path}",
        "stop": "에이전트는 정해진 스크립트를 따르며 모델을 호출하지 않습니다. Ctrl-C로 종료한 뒤 폴더를 삭제하면 됩니다.\n",
        "review": "{id} 티켓이 결정을 기다리고 있습니다: {url}",
    },
}
