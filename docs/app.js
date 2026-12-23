/* oh-my-symphony showcase behaviour.
   - i18n: browser-language auto-detect + EN/KO toggle. Prose only; commands and
     YAML stay identical across languages.
   - Web workspace tabs.
   Copy is rendered with DOM APIs only (textContent / createElement /
   replaceChildren). No HTML string is ever parsed. */
(function () {
  "use strict";

  const NBSP = " ";

  // Rich-copy segments. A dictionary value is either a plain string or an array
  // of strings and segment tuples built by these helpers.
  const code = (t) => ["code", t];
  const codeAlt = (t) => ["codeAlt", t];
  const agent = (t) => ["agent", t];
  const accent = (t) => ["accent", t];
  const link = (t, href) => ["link", t, href];
  const BR = ["br"];

  const AGENTS = [
    agent("Codex"), " · ", agent("Claude" + NBSP + "Code"), " · ", agent("Gemini"), " · ",
    agent("AGY"), " · ", agent("Kiro"), " · ", agent("OpenCode"), " · ", agent("Pi"), " · ",
    agent("Prime" + NBSP + "Agent")
  ];

  const I18N = {
    en: {
      "nav.features": "features",
      "nav.quickstart": "quickstart",
      "nav.agents": "agents",
      "nav.demo": "live demo",
      "nav.cta": "Get Started →",
      "hero.cta3": "Live Web Demo",
      "web.title": "Web workspace",
      "web.sub": "The same board in your browser. Decide in the Inbox, operate in the Kanban, and keep the TUI for the terminal.",
      "web.b1": ["Dedicated ", code("#/inbox"), " decision queue with colored inline diff and IME-safe review feedback."],
      "web.b2": [code("Search… ⌘K"), " Command Palette plus ", code("a"), "/", code("c"), "/", code("d"), "/", code("b"), " single-key triage shortcuts."],
      "web.b3": ["Full-width mobile bottom bar and ", code("More"), " sheet with 44px+ targets, light and dark themes, and EN/KO parity."],
      "web.try": "Try interactive web UI →",
      "web.tab1": "Inbox Workspace",
      "web.tab2": "Kanban Board",
      "hero.h1": ["One terminal.", BR, "One Kanban board.", BR, accent("Eight AI coding agents.")],
      "hero.sub": AGENTS.concat([" — pick per ticket, run in parallel inside isolated ", ["accentMono", "git" + NBSP + "worktree"], "s, watch live in a Jira-style TUI you never have to leave your terminal for."]),
      "hero.cta1": "Try it in 60 seconds",
      "hero.cta2": "View on GitHub",
      "hero.caption": [accent("›"), " columns are your tracker's states · cards show active agent, turn count, last event, accumulated tokens · ● running, ↻ retry queued, ✓ done."],
      "feat.title": "Why Symphony",
      "workflow.current": "Default: approve the chat intent once, then Todo → In Progress → Verify → Document → Done runs automatically. Human Review is an exception. Deep: the request reaches Review → Done and unlocks separate Build → QA → Verify → Document tickets. The orchestrator owns the configured merge; release publication is separate.",
      "feat.sub": "A file-first orchestrator fork with eight agents, a Jira-style TUI, a built-in web board, and local reliability guardrails.",
      "feat.c1.h": "No vendor lock-in",
      "feat.c1.b": ["Swap Codex ↔ Claude Code ↔ Gemini ↔ AGY ↔ Kiro ↔ OpenCode ↔ Pi ↔ Prime Agent with one YAML line. New agents drop in behind a thin ", code("AgentBackend"), " Protocol."],
      "feat.c2.h": "Live progress",
      "feat.c2.b": "Turn count, last event, accumulated tokens, and rate-limit headroom for every running card. No more \"is it stuck or just thinking?\" — and no SaaS dashboard to log into.",
      "feat.c3.h": "Parallel by default",
      "feat.c3.b": ["Every ticket gets its own ", code("git" + NBSP + "worktree"), " workspace. Agents can't step on each other. Headless mode mirrors progress to a Markdown file you can ", codeAlt("tail" + NBSP + "-F"), "."],
      "feat.c4.h": "No SaaS, no API key to try",
      "feat.c4.b": ["File-based Markdown Kanban means tickets live in ", code("git"), " next to your code. Linear and Jira are supported external trackers — you don't need either one."],
      "feat.c5.h": "Crash-safe local state",
      "feat.c5.b": "SQLite run leases block duplicate dispatch after restart, and issue flags keep retry, pause, and budget-exhausted state visible across process exit.",
      "feat.c6.h": "Operator-grade tooling",
      "feat.c6.b": [code("symphony" + NBSP + "doctor"), " catches common first-run failures. ", code("symphony" + NBSP + "service"), " runs one managed background service per workflow. ", code("/api/v1/health"), " reports runtime health."],
      "qs.title": "Try it in 60 seconds",
      "qs.sub": "Start with the file-board workflow, run doctor, then open the TUI or the web board. No agent yet? Run symphony demo for a sample project with a scripted agent and no model calls.",
      "qs.s1.h": "Install",
      "qs.s1.b": ["Install the ", code("symphony"), " CLI with ", code("uv tool install"), " (Python 3.12+), then run ", code("symphony project create"), " to get a ", code("WORKFLOW.md"), ", ", code("AGENTS.md"), ", and a file board."],
      "qs.s2.h": "Launch the TUI",
      "qs.s2.b": ["Point Symphony at any ", code("WORKFLOW.md"), ". Columns become Kanban lanes, cards become tickets."],
      "qs.s3.h": "Watch agents pick up tickets",
      "qs.s3.b": "Add a ticket; the configured agent claims it, runs in its own git worktree, and streams turn counts + tokens live.",
      "am.title": "Agent matrix",
      "am.sub": ["Each backend is a thin adapter over the agent's official CLI. Set ", code("agent.kind"), " in your ", code("WORKFLOW.md"), " — or mix backends per ticket."],
      "am.th.agent": "Agent",
      "am.th.cli": "CLI invocation",
      "am.th.transport": "Transport",
      "am.th.resume": "Resume",
      "am.th.bestfor": "Best for",
      "am.r1.transport": "JSON-RPC stdio · multi-turn",
      "am.r1.resume": "native",
      "am.r1.bestfor": "Original Symphony agent · long codebase sessions",
      "am.r2.transport": "NDJSON events · per-turn subprocess",
      "am.r2.bestfor": "Complex multi-file refactors · long planning",
      "am.r3.transport": "one-shot per turn · stdin → stdout",
      "am.r3.resume": "stateless",
      "am.r3.bestfor": "Quick edits · large-context one-shots",
      "am.r4.transport": "one-shot per turn · stdin → stdout",
      "am.r4.bestfor": "Forward path for Google Antigravity CLI runs",
      "am.r5.transport": "plain stdout · headless chat",
      "am.r5.bestfor": "Kiro headless workflows with API key or CLI login",
      "am.r6.transport": "JSON events · per-turn subprocess",
      "am.r6.bestfor": "Provider-flexible automation through OpenCode's CLI",
      "am.r7.transport": "JSONL events · per-turn subprocess",
      "am.r7.bestfor": "Multi-backend (Anthropic / OpenAI / Gemini / Bedrock under one CLI)",
      "who.title": "Who this is for",
      "who.c1.h": "Solo devs",
      "who.c1.b": "Running unattended overnight refactors across dozens of tickets while you sleep. macOS keep-awake stops the lock screen from killing your pipeline.",
      "who.c2.h": "Teams",
      "who.c2.b": "Parallelizing bug fixes, doc updates, or migration tickets across multiple coding agents simultaneously — without juggling multiple chat windows.",
      "who.c3.h": "Researchers & reviewers",
      "who.c3.b": "Comparing how Codex, Claude Code, Gemini, AGY/Antigravity, Kiro, OpenCode, Pi, and Prime Agent tackle the same task side by side — identical prompts, identical workspaces.",
      "cta.title": "Stop juggling AI coding CLIs.",
      "cta.sub": "One terminal. One Kanban. Eight agents working in parallel — visible, isolated, and yours.",
      "cta.b1": "Get started",
      "cta.b2": "Read the docs",
      "cta.meta1": ["Forked from ", link("openai/symphony", "https://github.com/openai/symphony")],
      "cta.meta2": ["Built on ", link("Textual", "https://textual.textualize.io")],
      "foot.desc": "A multi-agent fork of OpenAI's Symphony reference implementation. Stop juggling AI coding CLIs — run them in parallel under one Kanban board.",
      "foot.project": "Project",
      "foot.community": "Community",
      "foot.madewith": ["Designed with ", link("Stitch", "https://stitch.withgoogle.com"), " · hosted on GitHub Pages"]
    },
    ko: {
      "nav.features": "기능",
      "nav.quickstart": "빠른 시작",
      "nav.agents": "에이전트",
      "nav.demo": "라이브 데모",
      "nav.cta": "시작하기 →",
      "hero.cta3": "라이브 웹 데모",
      "web.title": "웹 워크스페이스",
      "web.sub": "같은 보드를 브라우저에서 연다. Inbox에서 결정하고, 칸반에서 운영하고, 터미널에서는 TUI를 그대로 쓴다.",
      "web.b1": ["전용 ", code("#/inbox"), " 결정 큐에서 색상 인라인 diff를 보고, 한글 입력(IME)에 안전한 리뷰 피드백을 남긴다."],
      "web.b2": [code("Search… ⌘K"), " 커맨드 팔레트와 ", code("a"), "/", code("c"), "/", code("d"), "/", code("b"), " 단일 키 트리아지 단축키."],
      "web.b3": ["전체 폭 모바일 하단 바와 ", code("More"), " 시트(44px 이상 터치 영역), 라이트·다크 테마, EN/KO 동등 지원."],
      "web.try": "인터랙티브 웹 UI 체험하기 →",
      "web.tab1": "Inbox 워크스페이스",
      "web.tab2": "칸반 보드",
      "hero.h1": ["터미널 하나.", BR, "칸반 보드 하나.", BR, accent("AI 코딩 에이전트 여덟.")],
      "workflow.current": "기본 흐름은 채팅 의도 승인 후 Todo → In Progress → Verify → Document → Done으로 자동 진행됩니다. Human Review는 예외 상태입니다. Deep은 요청 티켓의 Review → Done 이후 별도 Build → QA → Verify → Document 티켓을 실행합니다. 설정된 병합은 오케스트레이터가 수행하며 릴리스 공개는 별도입니다.",
      "hero.sub": AGENTS.concat([" — 티켓마다 골라, 격리된 ", ["accentMono", "git" + NBSP + "worktree"], " 안에서 병렬로 실행하고, 터미널을 벗어날 필요 없는 Jira 스타일 TUI에서 실시간으로 지켜본다."]),
      "hero.cta1": "60초 만에 체험하기",
      "hero.cta2": "GitHub에서 보기",
      "hero.caption": [accent("›"), " 컬럼은 트래커의 상태 · 카드는 실행 중 에이전트·턴 수·마지막 이벤트·누적 토큰을 표시 · ● 실행 중, ↻ 재시도 대기, ✓ 완료."],
      "feat.title": "Symphony를 쓰는 이유",
      "feat.sub": "파일 우선 오케스트레이터 포크 — 여덟 가지 에이전트, Jira 스타일 TUI, 내장 웹 보드, 로컬 신뢰성 guardrail을 더했다.",
      "feat.c1.h": "벤더 종속 없음",
      "feat.c1.b": ["YAML 한 줄로 Codex ↔ Claude Code ↔ Gemini ↔ AGY ↔ Kiro ↔ OpenCode ↔ Pi ↔ Prime Agent 교체. 새 에이전트는 얇은 ", code("AgentBackend"), " Protocol 뒤에 끼워 넣으면 된다."],
      "feat.c2.h": "실시간 진행 상황",
      "feat.c2.b": "실행 중인 모든 카드의 턴 수, 마지막 이벤트, 누적 토큰, 레이트 리밋 여유분 표시. \"멈춘 건가, 생각 중인가?\"는 이제 끝 — 로그인할 SaaS 대시보드도 없다.",
      "feat.c3.h": "기본이 병렬",
      "feat.c3.b": ["티켓마다 전용 ", code("git" + NBSP + "worktree"), " 워크스페이스를 갖는다. 에이전트끼리 서로 간섭하지 않는다. 헤드리스 모드는 진행 상황을 ", codeAlt("tail" + NBSP + "-F"), "로 따라갈 수 있는 Markdown 파일로 미러링한다."],
      "feat.c4.h": "체험에 SaaS·API 키 불필요",
      "feat.c4.b": ["파일 기반 Markdown 칸반이라 티켓이 코드 옆 ", code("git"), " 안에 함께 산다. Linear와 Jira는 외부 트래커로 지원하지만 — 둘 다 꼭 필요하진 않다."],
      "feat.c5.h": "Crash-safe 로컬 상태",
      "feat.c5.b": "SQLite run lease가 재시작 뒤 중복 디스패치를 막고, issue flag가 retry, pause, budget-exhausted 상태를 프로세스 종료 뒤에도 보존한다.",
      "feat.c6.h": "운영자급 도구",
      "feat.c6.b": [code("symphony" + NBSP + "doctor"), "는 첫 실행 실패를 잡는다. ", code("symphony" + NBSP + "service"), "는 워크플로별 관리형 백그라운드 서비스를 실행한다. ", code("/api/v1/health"), "가 런타임 상태를 보고한다."],
      "qs.title": "60초 만에 체험하기",
      "qs.sub": "파일 보드 워크플로로 시작해 doctor를 돌린 뒤 TUI나 웹 보드를 연다. 아직 에이전트가 없다면 symphony demo를 실행한다. 스크립트 에이전트가 모델 호출 없이 예제 프로젝트를 진행한다.",
      "qs.s1.h": "설치",
      "qs.s1.b": [code("uv tool install"), "로 ", code("symphony"), " CLI를 설치한다(Python 3.12+). 그다음 ", code("symphony project create"), "를 실행하면 ", code("WORKFLOW.md"), ", ", code("AGENTS.md"), ", 파일 보드가 생긴다."],
      "qs.s2.h": "TUI 실행",
      "qs.s2.b": ["Symphony를 아무 ", code("WORKFLOW.md"), "에 연결한다. 컬럼은 칸반 레인이 되고, 카드는 티켓이 된다."],
      "qs.s3.h": "에이전트가 티켓을 집어가는 걸 지켜보기",
      "qs.s3.b": "티켓을 추가하면 설정된 에이전트가 가져가 전용 git worktree에서 실행하며 턴 수와 토큰을 실시간으로 스트리밍한다.",
      "am.title": "에이전트 매트릭스",
      "am.sub": ["각 백엔드는 에이전트 공식 CLI 위의 얇은 어댑터다. ", code("WORKFLOW.md"), "에서 ", code("agent.kind"), "를 설정하거나 — 티켓마다 백엔드를 섞어 쓴다."],
      "am.th.agent": "에이전트",
      "am.th.cli": "CLI 호출",
      "am.th.transport": "전송 방식",
      "am.th.resume": "세션 재개",
      "am.th.bestfor": "추천 용도",
      "am.r1.transport": "JSON-RPC stdio · 멀티턴",
      "am.r1.resume": "네이티브",
      "am.r1.bestfor": "원조 Symphony 에이전트 · 긴 코드베이스 세션",
      "am.r2.transport": "NDJSON 이벤트 · 턴별 서브프로세스",
      "am.r2.bestfor": "복잡한 다중 파일 리팩터링 · 긴 계획 수립",
      "am.r3.transport": "턴당 원샷 · stdin → stdout",
      "am.r3.resume": "무상태",
      "am.r3.bestfor": "빠른 수정 · 대용량 컨텍스트 원샷",
      "am.r4.transport": "턴당 원샷 · stdin → stdout",
      "am.r4.bestfor": "Google Antigravity CLI 실행의 forward path",
      "am.r5.transport": "plain stdout · headless chat",
      "am.r5.bestfor": "API key 또는 CLI login을 쓰는 Kiro headless 워크플로",
      "am.r6.transport": "JSON 이벤트 · 턴별 서브프로세스",
      "am.r6.bestfor": "OpenCode CLI 기반 provider-flexible 자동화",
      "am.r7.transport": "JSONL 이벤트 · 턴별 서브프로세스",
      "am.r7.bestfor": "멀티 백엔드 (CLI 하나로 Anthropic / OpenAI / Gemini / Bedrock)",
      "who.title": "이런 분께",
      "who.c1.h": "1인 개발자",
      "who.c1.b": "잠든 사이 수십 개 티켓에 걸쳐 무인 야간 리팩터링을 돌린다. macOS 절전 방지가 잠금 화면이 파이프라인을 끊지 못하게 막는다.",
      "who.c2.h": "팀",
      "who.c2.b": "버그 수정, 문서 갱신, 마이그레이션 티켓을 여러 코딩 에이전트에 걸쳐 동시에 병렬화한다 — 여러 채팅 창을 저글링하지 않고.",
      "who.c3.h": "연구자 & 리뷰어",
      "who.c3.b": "Codex, Claude Code, Gemini, AGY/Antigravity, Kiro, OpenCode, Pi와 Prime Agent가 같은 작업을 어떻게 푸는지 나란히 비교한다 — 동일한 프롬프트, 동일한 워크스페이스.",
      "cta.title": "AI 코딩 CLI 저글링은 그만.",
      "cta.sub": "터미널 하나. 칸반 하나. 병렬로 일하는 에이전트 여덟 — 보이고, 격리되고, 당신의 것.",
      "cta.b1": "시작하기",
      "cta.b2": "문서 읽기",
      "cta.meta1": [link("openai/symphony", "https://github.com/openai/symphony"), "에서 포크"],
      "cta.meta2": [link("Textual", "https://textual.textualize.io"), " 기반"],
      "foot.desc": "OpenAI Symphony 레퍼런스 구현의 멀티에이전트 포크. AI 코딩 CLI 저글링은 그만 — 칸반 보드 하나 아래에서 병렬로 실행한다.",
      "foot.project": "프로젝트",
      "foot.community": "커뮤니티",
      "foot.madewith": [link("Stitch", "https://stitch.withgoogle.com"), "로 디자인 · GitHub Pages 호스팅"]
    }
  };

  // Segment kind -> [tag, className]. Unknown kinds are rejected.
  const SEGMENTS = {
    code: ["code", "code"],
    codeAlt: ["code", "code code--alt"],
    agent: ["span", "agent"],
    accent: ["span", "accent"],
    accentMono: ["span", "mono accent"],
    link: ["a", "text-link"]
  };

  function buildSegment(seg) {
    const kind = seg[0];
    if (kind === "br") return document.createElement("br");
    const spec = SEGMENTS[kind];
    if (!spec) throw new Error("i18n: unknown segment kind " + kind);
    const el = document.createElement(spec[0]);
    el.className = spec[1];
    el.textContent = seg[1];
    if (kind === "link") {
      const href = String(seg[2]);
      if (!/^https:\/\//.test(href)) throw new Error("i18n: rejected link " + href);
      el.href = href;
    }
    return el;
  }

  function render(node, value) {
    if (typeof value === "string") {
      node.textContent = value;
      return;
    }
    node.replaceChildren.apply(node, value.map(function (seg) {
      return typeof seg === "string" ? document.createTextNode(seg) : buildSegment(seg);
    }));
  }

  const STORAGE_KEY = "oms-lang";
  const SUPPORTED = ["en", "ko"];

  function detect() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && SUPPORTED.indexOf(saved) !== -1) return saved;
    } catch (e) { /* storage blocked: fall back to the browser language */ }
    const nav = (navigator.language || "en").toLowerCase();
    return nav.indexOf("ko") === 0 ? "ko" : "en";
  }

  function apply(lang) {
    if (SUPPORTED.indexOf(lang) === -1) lang = "en";
    const dict = I18N[lang];
    document.documentElement.lang = lang;
    const nodes = document.querySelectorAll("[data-i18n]");
    for (let i = 0; i < nodes.length; i++) {
      const value = dict[nodes[i].getAttribute("data-i18n")];
      if (value != null) render(nodes[i], value);
    }
    const btn = document.getElementById("lang-toggle");
    if (btn) {
      // The button advertises the language you switch TO.
      const target = lang === "ko" ? "en" : "ko";
      btn.textContent = target === "en" ? "EN" : "한국어";
      btn.lang = target;
      btn.setAttribute("aria-label", target === "en" ? "Switch to English" : "한국어로 전환");
    }
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* ignore */ }
  }

  let current = detect();
  apply(current);

  const toggle = document.getElementById("lang-toggle");
  if (toggle) {
    toggle.addEventListener("click", function () {
      current = current === "ko" ? "en" : "ko";
      apply(current);
    });
  }

  // ---------- Web workspace tabs ----------
  const tabs = document.querySelectorAll(".web-tab");
  const shot = document.getElementById("web-ui-shot");
  const path = document.getElementById("web-ui-path");
  const panel = document.getElementById("web-ui-panel");

  function select(tab) {
    for (let i = 0; i < tabs.length; i++) {
      const active = tabs[i] === tab;
      tabs[i].setAttribute("aria-selected", active ? "true" : "false");
      tabs[i].tabIndex = active ? 0 : -1;
    }
    shot.src = tab.getAttribute("data-shot");
    shot.alt = tab.getAttribute("data-alt");
    if (path) path.textContent = tab.getAttribute("data-path");
    if (panel) panel.setAttribute("aria-labelledby", tab.id);
  }

  if (tabs.length && shot) {
    for (let i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener("click", function () { select(tabs[i]); });
      tabs[i].addEventListener("keydown", function (event) {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        event.preventDefault();
        const step = event.key === "ArrowRight" ? 1 : -1;
        const next = tabs[(i + step + tabs.length) % tabs.length];
        select(next);
        next.focus();
      });
    }
  }
})();
