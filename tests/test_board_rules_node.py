"""Run the board's ticket-rule tests through the default pytest suite."""

from __future__ import annotations

import shutil
import subprocess
from pathlib import Path


def test_board_rules_in_node() -> None:
    node = shutil.which("node")
    assert node, "board rule verification requires Node.js on PATH"
    result = subprocess.run(
        [node, "--test", "tests/board_rules.test.mjs"],
        cwd=Path(__file__).resolve().parents[1],
        capture_output=True,
        text=True,
        timeout=90,
    )
    assert result.returncode == 0, result.stdout + result.stderr
