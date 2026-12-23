"""Routes: stats, SPA index and static assets."""

from __future__ import annotations

import asyncio
import hashlib
import re

from aiohttp import web

from ..orchestrator import Orchestrator
from .context import _Ctx
from .security import (
    STATIC_DIR,
    _json_error,
    _wrap,
)


_ASSET_URL = re.compile(r'(?<=")/static/([\w.-]+)(?=")')


def _versioned_index() -> str:
    """The page, with each script and style address carrying a content hash.

    A browser that cached a file from a build without `no-cache` keeps using it
    under the old address, so a changed file needs a new one.
    """

    def add_version(match: re.Match[str]) -> str:
        digest = hashlib.sha256((STATIC_DIR / match[1]).read_bytes()).hexdigest()
        return f"{match[0]}?v={digest[:12]}"

    return _ASSET_URL.sub(add_version, (STATIC_DIR / "index.html").read_text(encoding="utf-8"))


async def _revalidate_ui_files(
    request: web.Request, response: web.StreamResponse
) -> None:
    """Make browsers check the page and its scripts against the ETag.

    They only work as a set, and without this a browser may keep an old script
    next to a new one after an upgrade.
    """
    if request.path == "/" or request.path.startswith("/static/"):
        response.headers.setdefault("Cache-Control", "no-cache")


def _register_meta_routes(
    app: web.Application, ctx: _Ctx, orchestrator: Orchestrator
) -> None:
    async def handle_stats(request: web.Request) -> web.Response:
        try:
            days = int(request.query.get("days", "30"))
        except ValueError:
            return _json_error(400, "invalid_days", "days must be an integer")
        days = max(1, min(days, 365))
        cfg = ctx.config()
        # Completion = arrival in "Done" when the board has one; otherwise
        # any terminal state that is not a parking lane.
        terminal = {s.lower() for s in cfg.tracker.terminal_states}
        skip = {cfg.tracker.archive_state.lower(), "cancelled", "blocked"}
        done_states = {"done"} if "done" in terminal else (terminal - skip or {"done"})
        aggregated = await asyncio.to_thread(
            ctx.stats().aggregate, days, done_states, cfg.tracker.active_states
        )
        snapshot = orchestrator.snapshot()
        aggregated["live"] = {
            "running": snapshot["counts"]["running"],
            "retrying": snapshot["counts"]["retrying"],
            "session_totals": snapshot["codex_totals"],
        }
        return web.json_response(aggregated)

    async def handle_index(request: web.Request) -> web.StreamResponse:
        try:
            page = await asyncio.to_thread(_versioned_index)
        except FileNotFoundError:
            return web.Response(
                text="symphony web UI assets missing; reinstall the package",
                status=503,
            )
        etag = hashlib.sha256(page.encode("utf-8")).hexdigest()
        known = request.if_none_match or ()
        if any(tag.value in (etag, "*") for tag in known):
            response = web.Response(status=304)
        else:
            response = web.Response(text=page, content_type="text/html")
        response.etag = etag
        return response

    app.on_response_prepare.append(_revalidate_ui_files)
    app.router.add_get("/api/v1/stats", _wrap(handle_stats))
    app.router.add_get("/", handle_index)
    if STATIC_DIR.is_dir():
        app.router.add_static("/static/", STATIC_DIR, show_index=False)
