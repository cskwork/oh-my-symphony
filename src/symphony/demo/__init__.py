"""`symphony demo`: a disposable board whose agent follows a fixed script.

The orchestrator, worktrees, verify gate, merge, and web board are the real
ones. Only the agent is scripted, so no agent CLI, account, or model call is
needed.

- `scenario`: pure rules. Which files and ticket sections one turn produces.
- `texts`: ticket and evidence copy in English and Korean.
- `agent`: the scripted agent process (Agent Client Protocol over stdio).
- `project`: creates or reopens the disposable Git project.
"""

from __future__ import annotations

from ..workflow import ServiceConfig

DEMO_AGENT_KIND = "demo"
DEMO_AGENT_MODULE = "symphony.demo.agent"


def is_demo_board(cfg: ServiceConfig) -> bool:
    """True while the board's default agent is the scripted one.

    Read from the live config, so a user who points the board at a real agent
    stops seeing the "no model calls" notice.
    """
    profile = cfg.agent.profiles.get(DEMO_AGENT_KIND)
    return (
        cfg.agent.kind == DEMO_AGENT_KIND
        and profile is not None
        and DEMO_AGENT_MODULE in profile.command
        and not cfg.agent.stage_kinds
    )
