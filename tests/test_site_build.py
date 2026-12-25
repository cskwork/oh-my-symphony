"""The published site: landing page, and the practice board built from this checkout."""

from __future__ import annotations

import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

from symphony.demo import texts

ROOT = Path(__file__).resolve().parent.parent
STATIC = ROOT / "src" / "symphony" / "web" / "static"


@pytest.fixture(scope="module")
def site(tmp_path_factory: pytest.TempPathFactory) -> Path:
    out = tmp_path_factory.mktemp("site") / "out"
    # `-S` hides installed packages: the Pages runner has none of them.
    subprocess.run(
        [sys.executable, "-S", str(ROOT / "scripts" / "build_site.py"), str(out)],
        check=True,
        capture_output=True,
        text=True,
        timeout=120,
    )
    return out


def test_practice_board_is_the_shipped_board(site: Path) -> None:
    for path in STATIC.rglob("*"):
        if path.is_file() and path != STATIC / "index.html":
            copy = site / "demo" / "static" / path.relative_to(STATIC)
            assert copy.read_bytes() == path.read_bytes()
    page = (site / "demo" / "index.html").read_text(encoding="utf-8")
    assert '"/static/' not in page
    scripts = re.findall(r'<script src="([^"]+)"', page)
    assert scripts.index("demo-api.js") < scripts.index("static/i18n.js")


@pytest.mark.parametrize("page", ["index.html", "demo/index.html"])
def test_every_local_address_on_the_page_exists(site: Path, page: str) -> None:
    source = site / page
    html = source.read_text(encoding="utf-8")
    ids = set(re.findall(r'\bid="([^"]+)"', html))
    for target in re.findall(r'\b(?:href|src)="([^"]*)"', html):
        if re.match(r"(https?|data):", target) or target.startswith("#/"):
            continue
        if target.startswith("#"):
            assert target[1:] in ids, target
            continue
        path = source.parent / target.split("?")[0]
        assert (path / "index.html" if target.endswith("/") else path).is_file(), target


def test_practice_tickets_come_from_symphony_demo(site: Path) -> None:
    scenario = (site / "demo" / "scenario.js").read_text(encoding="utf-8")
    for spec in texts.SPECS.values():
        for title in spec.title.values():
            assert title in scenario
    assert not re.search(r"/(Users|home|private|tmp|var)/", scenario)


def test_landing_copy_exists_in_both_languages() -> None:
    html = (ROOT / "docs" / "index.html").read_text(encoding="utf-8")
    script = (ROOT / "docs" / "app.js").read_text(encoding="utf-8")
    english, korean = script.split("\n    ko: {", 1)
    keys = [set(re.findall(r'^      "([\w.]+)":', part, re.M)) for part in (english, korean)]
    assert keys[0] == keys[1]
    used = set(re.findall(r'data-(?:i18n(?:-label|-alt)?|alt-key)="([^"]+)"', html))
    assert used <= keys[0]
    for base in re.findall(r'data-shot-(?:base|name)="([^"]+)"', html):
        for suffix in (".png", ".ko.png"):
            assert (ROOT / "docs" / f"{base}{suffix}").is_file()


def test_first_commands_on_the_landing_page_run_the_demo() -> None:
    html = (ROOT / "docs" / "index.html").read_text(encoding="utf-8")
    quickstart = html[html.index('id="quickstart"') :]
    boxes = [re.sub(r"<[^>]+>", "", box) for box in re.findall(r"<pre.*?</pre>", quickstart, re.S)]
    assert boxes[0].splitlines()[-1] == "symphony demo"
    assert "symphony project create" not in boxes[0]
    assert "symphony board new TASK-1" in boxes[1]


def test_practice_board_behaviour_in_node(site: Path) -> None:
    node = shutil.which("node")
    assert node, "practice board verification requires Node.js on PATH"
    result = subprocess.run(
        [node, "--test", "tests/demo_api.test.mjs"],
        cwd=ROOT,
        env={**os.environ, "SYMPHONY_SITE": str(site)},
        capture_output=True,
        text=True,
        timeout=90,
    )
    assert result.returncode == 0, result.stdout + result.stderr
