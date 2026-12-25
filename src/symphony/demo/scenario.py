"""What the scripted agent does in one turn. Pure: no files, no clock, no I/O."""

from __future__ import annotations

import re
from dataclasses import dataclass, field

from .texts import SPECS, TEXTS, TicketSpec

VERIFY_FAILURE = "## Verify Failure"
FIX_APPLIED = "## Fix"
REVIEW_FEEDBACK = "## Review feedback"
FEEDBACK_RECORDED = "## Feedback Recorded"


@dataclass(frozen=True)
class Turn:
    """One scripted turn: what to say, write, and append, and where to go."""

    activity: tuple[str, ...]
    next_state: str
    sections: str
    files: dict[str, str] = field(default_factory=dict)
    run_tests: bool = False


def _count(body: str, heading: str) -> int:
    return len(re.findall(rf"^{re.escape(heading)}\s*$", body, re.MULTILINE))


def _latest_feedback(body: str) -> str:
    _, _, tail = body.rpartition(f"{REVIEW_FEEDBACK}\n")
    return re.split(r"^## ", tail, maxsplit=1, flags=re.MULTILINE)[0].strip()


def plan_turn(
    identifier: str, title: str, state: str, body: str, lang: str = "en"
) -> Turn | None:
    """Return the scripted turn for a ticket, or None outside the agent lanes."""
    text = TEXTS[lang]
    spec = SPECS.get(identifier)
    lane = state.strip().lower()
    if lane == "todo":
        return Turn(text["triage_steps"], "In Progress", text["triage"])
    if lane == "in progress":
        return _build_turn(identifier, title, body, spec, lang)
    if lane == "verify":
        return Turn(
            text["verify_steps"],
            "Document",
            text["verify"].format(id=identifier),
            run_tests=True,
        )
    if lane == "document":
        needs_person = spec is None or spec.needs_review
        sections = text["document"].format(id=identifier, title=title)
        if needs_person:
            question = spec.question[lang] if spec else text["custom_question"]
            if _count(body, REVIEW_FEEDBACK):
                question = f"{text['feedback_seen']}\n\n{question}"
            sections += text["review"].format(question=question)
        return Turn(
            text["document_steps"],
            "Human Review" if needs_person else "Done",
            sections,
            files={
                f"docs/changes/{identifier}.md": text["change_note"].format(
                    id=identifier, title=title
                )
            },
        )
    return None


def _build_turn(
    identifier: str, title: str, body: str, spec: TicketSpec | None, lang: str
) -> Turn:
    text = TEXTS[lang]
    notes = f"docs/{identifier}/work/notes.md"
    if _count(body, VERIFY_FAILURE) > _count(body, FIX_APPLIED):
        return Turn(
            text["fix_steps"],
            "Verify",
            text["fix"],
            files={**(spec.files if spec else {}), notes: text["fix"]},
        )
    if _count(body, REVIEW_FEEDBACK) > _count(body, FEEDBACK_RECORDED):
        round_no = _count(body, REVIEW_FEEDBACK)
        return Turn(
            text["feedback_steps"],
            "Verify",
            text["feedback"].format(id=identifier, n=round_no),
            files={
                f"docs/{identifier}/work/review-{round_no}.md": _latest_feedback(body)
                + "\n"
            },
        )
    if spec is None:
        files = {f"requests/{identifier}.md": f"# {title}\n\n{text['custom_file']}\n"}
        summary, steps = text["custom_summary"], text["custom_steps"]
    else:
        # A spec with `first_try` ships a real bug first, so the visitor sees
        # the verify gate reject it before the fix goes through.
        files = {**spec.files, **spec.first_try}
        summary, steps = spec.summary[lang], spec.steps[lang]
    return Turn(
        steps,
        "Verify",
        text["build"].format(summary=summary, files=", ".join(f"`{f}`" for f in files)),
        files={**files, notes: f"# {identifier}\n\n{summary}\n"},
    )
