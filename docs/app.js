/* oh-my-symphony showcase behaviour.
   - i18n: browser-language auto-detect + EN/KO toggle. Prose only; commands and
     YAML stay identical across languages.
   - Demo links, screenshots and commands follow the page language.
   - Web board tabs and copy buttons.
   Copy is rendered with DOM APIs only (textContent / createElement /
   replaceChildren). No HTML string is ever parsed. */
(function () {
  "use strict";

  const NBSP = " ";

  // Rich-copy segments. A dictionary value is either a plain string or an array
  // of strings and segment tuples built by these helpers.
  const code = (t) => ["code", t];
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
      "nav.why": "why",
      "nav.features": "features",
      "nav.quickstart": "quickstart",
      "nav.agents": "agents",
      "nav.demo": "web demo",
      "nav.cta": "Get Started →",
      "nav.page": "On this page",
      "hero.h1": ["Write the work as cards.", BR, accent("AI coding agents"), BR, "do it in parallel."],
      "hero.sub": "Each agent works in its own copy of your project. You look only at the cards that need a decision, then approve or ask for changes.",
      "hero.who": "A free, open-source tool for developers and teams who use AI coding agents.",
      "hero.cta1": "Try it in 60 seconds",
      "hero.cta2": "View on GitHub",
      "hero.cta3": "See it without installing",
      "hero.agents": ["Works with "].concat(AGENTS),
      "hero.caption": "The board in the terminal. Each card shows its agent, turn count, last event, and tokens used. ● is running, ↻ waits to retry, ✓ is done.",
      "hero.phone": "A card that waits for your decision, on the web board.",
      "hero.phoneAlt": "A card in the web board's Inbox. The agent asks whether 30 days is the right limit. Approve and Request changes buttons follow, with the passed check below.",
      "why.title": "Why use it?",
      "why.sub": "With several AI coding agents you end up with several terminal windows, agents that overwrite each other's files, and no clear view of who does what. Symphony gives every card its own workspace and shows the progress on one board.",
      "cmp.title": "How it differs",
      "cmp.c1": "Terminals by hand",
      "cmp.c2": "OpenAI Symphony (the original)",
      "cmp.c3": "oh-my-symphony",
      "cmp.r1": "List of work",
      "cmp.r1c1": "You keep your own list",
      "cmp.r1c2": "An outside tracker: Linear, GitHub Issues, Jira, and others",
      "cmp.r1c3": "Markdown cards in your repository. Linear and Jira also work",
      "cmp.r2": "Agents",
      "cmp.r2c1": "One per window",
      "cmp.r2c2": "Codex",
      "cmp.r2c3": "Eight, including Codex, Claude Code, and Gemini. Pick one per card",
      "cmp.r3": "File conflicts",
      "cmp.r3c1": "Agents in one folder can overwrite each other",
      "cmp.r3c2": "A separate workspace per card",
      "cmp.r3c3": "A separate workspace per card, merged when the card is done",
      "cmp.r4": "Checking and approving",
      "cmp.r4c1": "You look through every window",
      "cmp.r4c2": "You watch a status page and review in the outside tracker",
      "cmp.r4c3": "You watch and approve on one board, in the terminal or the browser",
      "cmp.source": ["The original is described as in the ", link("openai/symphony", "https://github.com/openai/symphony"), " README of December 2026."],
      "role.title": "Who does what",
      "role.a.h": "You ask",
      "role.a.b": "Write what you need in one line and it becomes a card. After a developer has set it up once, planners can do this in the browser too.",
      "role.b.h": "Agents work",
      "role.b.b": "Each agent takes a card, writes the code, runs the tests, and records what changed. Several cards move at the same time.",
      "role.c.h": "You decide",
      "role.c.b": "Only a card that needs a person stops and waits. Read the question and the test results, then approve or ask for changes.",
      "web.title": "The web board",
      "web.sub": "The same board in your browser. Cards that wait for your decision are at the top of the Inbox.",
      "web.b1": "One screen shows why a card needs you, which checks passed, and which files changed.",
      "web.b2": "Approve, and the change is merged. Ask for changes, and the agent works on it again with your comment.",
      "web.b3": "It fits phone screens, and comes in English and Korean, light and dark.",
      "web.b4": ["You can review from the keyboard: ", code("a"), " approves, ", code("c"), " asks for changes, ", code("d"), " shows the diff, ", code("⌘K"), " searches."],
      "web.try": "Try the web board now →",
      "web.tab1": "Inbox",
      "web.tab2": "Board",
      "web.alt1": "The web board's Inbox: the list of cards beside a card that waits for approval, with its checks and changed files.",
      "web.alt2": "The web board: columns of cards from Todo to Document, with the cards that wait for review and the finished ones below.",
      "web.phone": "The Inbox on a phone, sorted by what needs you first.",
      "web.phoneAlt": "The Inbox list on a phone: one card needs a decision, two agents are working, one card is done.",
      "flow.title": "The path of a card",
      "flow.s1": "Waiting to start",
      "flow.s2": "Code and tests",
      "flow.s3": "Review and full test run",
      "flow.s4": "Record of the change",
      "flow.s5": "Merged",
      "workflow.current": "If a check fails, the card goes back to In Progress. A card that needs a person waits in Human Review. A longer setup with separate Build, QA, Verify, and Document cards is available. Publishing a release is never automatic.",
      "feat.title": "What you get",
      "feat.sub": "The parts that keep several agents under control on your own computer.",
      "feat.c1.h": "Change agents with one line",
      "feat.c1.b": ["Set ", code("agent.kind"), " to move between Codex, Claude Code, Gemini, AGY, Kiro, OpenCode, Pi, and Prime Agent. Nothing else in your project changes."],
      "feat.c2.h": "See what each agent is doing",
      "feat.c2.b": "Every running card shows its turn count, last event, tokens used, and how much of the rate limit is left. You can tell a stuck agent from a busy one.",
      "feat.c3.h": "No file conflicts while they work",
      "feat.c3.b": ["Every card gets its own ", code("git" + NBSP + "worktree"), ", a separate working copy of the repository. Agents cannot edit each other's files."],
      "feat.c4.h": "Your cards stay in your repository",
      "feat.c4.b": ["Cards are Markdown files next to your code in ", code("git"), ". There is no service to sign up for. You can connect Linear or Jira if you already use them."],
      "feat.c5.h": "Safe to restart",
      "feat.c5.b": "The run history is stored on your computer. After a restart the same card is not started twice, and paused, retrying, and over-budget cards keep their state.",
      "feat.c6.h": "Checks and background running",
      "feat.c6.b": [code("symphony" + NBSP + "doctor"), " finds setup problems before the first run. ", code("symphony" + NBSP + "service"), " keeps the board running in the background."],
      "qs.title": "Try it in 60 seconds",
      "qs.sub": ["No account, API key, or agent is needed. You need Python 3.12+, Git, and ", link("uv", "https://docs.astral.sh/uv/getting-started/installation/"), "."],
      "qs.copy": "Copy",
      "qs.copied": "Copied",
      "qs.copyFailed": "Press ⌘C or Ctrl+C",
      "qs.s1.h": "Run the demo",
      "qs.s1.b": "Paste the two lines. A sample project appears and the terminal prints a board address. Open it and watch four cards move; one of them waits for your approval. No AI model is called.",
      "qs.demoCommand": "symphony demo",
      "qs.s2.h": "Use it on your project",
      "qs.s2.b": ["Now you need an agent CLI such as Codex or Claude Code. These lines create a project, add the first card, check the setup, and start the board. If something is missing, ", code("symphony doctor"), " says what to do."],
      "qs.s2.c": ["The default agent is Codex. To use another one, change ", code("agent.kind"), " in ", code("WORKFLOW.md"), ". If you prefer the terminal, run ", code("symphony tui"), " instead of the last line."],
      "qs.ticketCommand": "symphony board new TASK-1 \"Fix the login error message\"",
      "am.title": "Which agent for what",
      "am.sub": ["Symphony runs each agent through its official command-line tool. Set one for the whole project with ", code("agent.kind"), " in ", code("WORKFLOW.md"), ", or a different one on a single card."],
      "am.th.agent": "Agent",
      "am.th.cli": "Command it runs",
      "am.th.transport": "How it connects",
      "am.th.resume": "Resume",
      "am.th.bestfor": "Best for",
      "am.r1.transport": "JSON-RPC stdio · multi-turn",
      "am.r1.resume": "native",
      "am.r1.bestfor": "Long sessions in a large codebase. The agent the original Symphony uses",
      "am.r2.transport": "NDJSON events · per-turn subprocess",
      "am.r2.bestfor": "Large changes across many files, and long planning",
      "am.r3.transport": "one-shot per turn · stdin → stdout",
      "am.r3.resume": "stateless",
      "am.r3.bestfor": "Quick edits, and questions that need a lot of context at once",
      "am.r4.transport": "one-shot per turn · stdin → stdout",
      "am.r4.bestfor": "Work with Google's Antigravity CLI",
      "am.r5.transport": "plain stdout · headless chat",
      "am.r5.bestfor": "Kiro without its editor, with an API key or CLI login",
      "am.r6.transport": "JSON events · per-turn subprocess",
      "am.r6.bestfor": "Switching between model providers in OpenCode",
      "am.r7.transport": "JSONL events · per-turn subprocess",
      "am.r7.bestfor": "Anthropic, OpenAI, Gemini, and Bedrock models from one CLI",
      "am.r8.transport": "JSONL events · per-turn subprocess",
      "am.r8.bestfor": "Prime Agent subscriptions and provider API keys",
      "who.title": "Who this is for",
      "who.c1.h": "Developers who work alone",
      "who.c1.b": "Queue many small cards and let them run overnight. On a Mac, Symphony keeps the computer awake while agents work.",
      "who.c2.h": "Teams",
      "who.c2.b": "Handle bug fixes, documentation, and migrations at the same time. Planners add requests and approve results on the same board.",
      "who.c3.h": "People who compare agents",
      "who.c3.b": "Give the same task to different agents, each in its own workspace, and compare the results side by side.",
      "cta.title": "See four cards finish first.",
      "cta.sub": "The demo runs on your computer without an account, and you can delete it afterwards.",
      "cta.b1": "Get started",
      "cta.b2": "Read the docs",
      "cta.meta1": ["Forked from ", link("openai/symphony", "https://github.com/openai/symphony")],
      "cta.meta2": ["Built on ", link("Textual", "https://textual.textualize.io")],
      "foot.desc": "A fork of OpenAI's Symphony reference implementation that runs eight kinds of AI coding agent on one Kanban board.",
      "foot.project": "Project",
      "foot.community": "Community",
      "foot.madewith": ["Designed with ", link("Stitch", "https://stitch.withgoogle.com"), " · hosted on GitHub Pages"]
    },
    ko: {
      "nav.why": "쓰는 이유",
      "nav.features": "기능",
      "nav.quickstart": "빠른 시작",
      "nav.agents": "에이전트",
      "nav.demo": "웹 데모",
      "nav.cta": "시작하기 →",
      "nav.page": "이 페이지의 내용",
      "hero.h1": ["할 일을 카드로 적으면", BR, accent("AI 코딩 에이전트"), "들이", BR, "동시에 처리합니다."],
      "hero.sub": "에이전트마다 프로젝트 사본을 따로 만들어 작업합니다. 사람은 결정이 필요한 카드만 보고 승인하거나 변경을 요청합니다.",
      "hero.who": "AI 코딩 에이전트를 쓰는 개발자와 팀을 위한 무료 오픈소스 도구입니다.",
      "hero.cta1": "60초 만에 체험하기",
      "hero.cta2": "GitHub에서 보기",
      "hero.cta3": "설치 없이 웹에서 보기",
      "hero.agents": ["지원하는 에이전트: "].concat(AGENTS),
      "hero.caption": "터미널에서 보는 보드입니다. 카드마다 담당 에이전트, 턴 수, 마지막 이벤트, 사용한 토큰이 나옵니다. ●는 실행 중, ↻는 재시도 대기, ✓는 완료입니다.",
      "hero.phone": "웹 보드에서 사람의 결정을 기다리는 카드입니다.",
      "hero.phoneAlt": "웹 보드의 인박스에서 연 카드. 에이전트가 보관 기간을 30일로 확정해도 되는지 묻고, 승인 버튼과 변경 요청 버튼, 통과한 검사가 이어진다.",
      "why.title": "왜 쓰나요?",
      "why.sub": "AI 코딩 에이전트를 여러 개 쓰면 터미널 창이 늘어나고, 에이전트끼리 같은 파일을 덮어쓰고, 누가 무엇을 하는지 알기 어렵습니다. Symphony는 카드마다 작업 공간을 따로 만들고 진행 상황을 보드 하나에 보여 줍니다.",
      "cmp.title": "다른 방법과의 차이",
      "cmp.c1": "터미널을 직접 여러 개 띄울 때",
      "cmp.c2": "원본 OpenAI Symphony",
      "cmp.c3": "oh-my-symphony",
      "cmp.r1": "할 일 목록",
      "cmp.r1c1": "직접 따로 정리합니다",
      "cmp.r1c2": "Linear, GitHub Issues, Jira 같은 외부 도구에 둡니다",
      "cmp.r1c3": "저장소 안의 Markdown 카드에 둡니다. Linear와 Jira도 연결할 수 있습니다",
      "cmp.r2": "에이전트",
      "cmp.r2c1": "창마다 하나씩 실행합니다",
      "cmp.r2c2": "Codex를 사용합니다",
      "cmp.r2c3": "Codex, Claude Code, Gemini 등 여덟 가지 중에서 카드마다 고릅니다",
      "cmp.r3": "파일 충돌",
      "cmp.r3c1": "같은 폴더에서 작업하면 서로 덮어쓸 수 있습니다",
      "cmp.r3c2": "카드마다 작업 공간을 나눕니다",
      "cmp.r3c3": "카드마다 작업 공간을 나누고, 카드가 끝나면 병합합니다",
      "cmp.r4": "확인과 승인",
      "cmp.r4c1": "창을 하나씩 살펴봅니다",
      "cmp.r4c2": "상태 화면에서 지켜보고, 검토는 외부 도구에서 합니다",
      "cmp.r4c3": "터미널이나 브라우저의 보드 하나에서 지켜보고 승인합니다",
      "cmp.source": ["원본에 관한 내용은 2026년 12월의 ", link("openai/symphony", "https://github.com/openai/symphony"), " README를 기준으로 적었습니다."],
      "role.title": "누가 무엇을 하나요?",
      "role.a.h": "사람이 요청합니다",
      "role.a.b": "필요한 일을 한 줄로 적으면 카드가 됩니다. 개발자가 한 번 설치해 두면 기획자도 브라우저에서 요청할 수 있습니다.",
      "role.b.h": "에이전트가 작업합니다",
      "role.b.b": "에이전트가 카드를 하나씩 맡아 코드를 쓰고, 테스트를 실행하고, 바뀐 내용을 기록합니다. 여러 카드가 동시에 진행됩니다.",
      "role.c.h": "사람이 결정합니다",
      "role.c.b": "사람의 확인이 필요한 카드만 멈추고 기다립니다. 질문과 테스트 결과를 보고 승인하거나 변경을 요청합니다.",
      "web.title": "웹 보드",
      "web.sub": "같은 보드를 브라우저에서 볼 수 있습니다. 결정을 기다리는 카드는 인박스 맨 위에 나옵니다.",
      "web.b1": "확인이 필요한 이유, 통과한 검사, 바뀐 파일을 한 화면에서 봅니다.",
      "web.b2": "승인하면 변경 내용이 병합됩니다. 변경을 요청하면 에이전트가 의견을 반영해 다시 작업합니다.",
      "web.b3": "휴대폰 화면에 맞게 표시되고, 한국어와 영어, 밝은 화면과 어두운 화면을 지원합니다.",
      "web.b4": ["키보드로도 검토할 수 있습니다. ", code("a"), "는 승인, ", code("c"), "는 변경 요청, ", code("d"), "는 변경 내용 보기, ", code("⌘K"), "는 검색입니다."],
      "web.try": "웹 보드를 바로 체험하기 →",
      "web.tab1": "인박스",
      "web.tab2": "보드",
      "web.alt1": "웹 보드의 인박스. 왼쪽에 카드 목록이 있고, 오른쪽에 승인을 기다리는 카드와 통과한 검사, 바뀐 파일이 있다.",
      "web.alt2": "웹 보드. Todo부터 Document까지 카드가 놓인 열이 있고, 아래에 검토를 기다리는 카드와 끝난 카드가 있다.",
      "web.phone": "휴대폰에서 본 인박스입니다. 확인이 필요한 카드가 먼저 나옵니다.",
      "web.phoneAlt": "휴대폰의 인박스 목록. 결정이 필요한 카드가 한 개, 에이전트가 작업 중인 카드가 두 개, 완료된 카드가 한 개 있다.",
      "flow.title": "카드가 진행되는 순서",
      "flow.s1": "시작 대기",
      "flow.s2": "코드 작성과 테스트",
      "flow.s3": "검토와 전체 테스트",
      "flow.s4": "변경 내용 기록",
      "flow.s5": "병합 완료",
      "workflow.current": "검사에 실패한 카드는 In Progress로 돌아갑니다. 사람의 확인이 필요한 카드는 Human Review에서 기다립니다. Build, QA, Verify, Document 카드를 따로 두는 더 긴 방식도 고를 수 있습니다. 릴리스는 자동으로 공개되지 않습니다.",
      "feat.title": "주요 기능",
      "feat.sub": "내 컴퓨터에서 여러 에이전트를 관리하는 데 필요한 기능입니다.",
      "feat.c1.h": "한 줄로 에이전트 교체",
      "feat.c1.b": [code("agent.kind"), "만 바꾸면 Codex, Claude Code, Gemini, AGY, Kiro, OpenCode, Pi, Prime Agent 중 원하는 에이전트를 쓸 수 있습니다. 프로젝트의 다른 부분은 바꾸지 않아도 됩니다."],
      "feat.c2.h": "에이전트별 진행 상황",
      "feat.c2.b": "실행 중인 카드마다 턴 수, 마지막 이벤트, 사용한 토큰, 남은 사용 한도가 나옵니다. 멈춘 에이전트와 일하는 에이전트를 구분할 수 있습니다.",
      "feat.c3.h": "작업 중 파일 충돌 방지",
      "feat.c3.b": ["카드마다 저장소의 작업 사본인 ", code("git" + NBSP + "worktree"), "를 따로 만듭니다. 에이전트가 다른 에이전트의 파일을 고치지 않습니다."],
      "feat.c4.h": "저장소에 보관하는 카드",
      "feat.c4.b": ["카드는 코드 옆에 두는 Markdown 파일이며 ", code("git"), "으로 관리합니다. 가입할 서비스가 없습니다. 이미 Linear나 Jira를 쓴다면 연결할 수 있습니다."],
      "feat.c5.h": "다시 켜도 이어지는 상태",
      "feat.c5.b": "실행 기록을 내 컴퓨터에 저장합니다. 다시 켜도 같은 카드가 두 번 시작되지 않고, 일시정지, 재시도 대기, 예산 초과 상태가 그대로 남습니다.",
      "feat.c6.h": "설정 점검과 백그라운드 실행",
      "feat.c6.b": [code("symphony" + NBSP + "doctor"), "가 첫 실행 전에 설정 문제를 찾아 줍니다. ", code("symphony" + NBSP + "service"), "는 보드를 백그라운드에서 계속 실행합니다."],
      "qs.title": "60초 만에 체험하기",
      "qs.sub": ["계정, API 키, 에이전트가 없어도 됩니다. Python 3.12 이상, Git, ", link("uv", "https://docs.astral.sh/uv/getting-started/installation/"), "가 필요합니다."],
      "qs.copy": "복사",
      "qs.copied": "복사했습니다",
      "qs.copyFailed": "⌘C 또는 Ctrl+C를 누르세요",
      "qs.s1.h": "데모 실행하기",
      "qs.s1.b": "두 줄을 붙여 넣으면 예시 프로젝트가 만들어지고 터미널에 보드 주소가 나옵니다. 주소를 열면 카드 네 개가 진행되고, 그중 한 개는 승인을 기다립니다. AI 모델은 호출하지 않습니다.",
      "qs.demoCommand": "symphony demo --lang ko",
      "qs.s2.h": "내 프로젝트에 쓰기",
      "qs.s2.b": ["이제 Codex나 Claude Code 같은 에이전트 CLI가 필요합니다. 아래 명령은 프로젝트를 만들고, 첫 카드를 추가하고, 설정을 점검한 뒤 보드를 켭니다. 빠진 것이 있으면 ", code("symphony doctor"), "가 할 일을 알려 줍니다."],
      "qs.s2.c": ["기본 에이전트는 Codex입니다. 다른 에이전트를 쓰려면 ", code("WORKFLOW.md"), "에서 ", code("agent.kind"), "를 바꿉니다. 터미널에서 보고 싶다면 마지막 줄 대신 ", code("symphony tui"), "를 실행합니다."],
      "qs.ticketCommand": "symphony board new TASK-1 \"로그인 오류 문구 고치기\"",
      "am.title": "어떤 에이전트를 언제 쓰나요?",
      "am.sub": ["Symphony는 각 에이전트의 공식 명령줄 도구를 실행합니다. ", code("WORKFLOW.md"), "의 ", code("agent.kind"), "로 프로젝트 전체의 에이전트를 정하고, 카드마다 다르게 정할 수도 있습니다."],
      "am.th.agent": "에이전트",
      "am.th.cli": "실행하는 명령",
      "am.th.transport": "연결 방식",
      "am.th.resume": "세션 재개",
      "am.th.bestfor": "추천 용도",
      "am.r1.transport": "JSON-RPC stdio · 멀티턴",
      "am.r1.resume": "기본 지원",
      "am.r1.bestfor": "큰 코드베이스에서 오래 이어지는 작업. 원본 Symphony가 쓰는 에이전트입니다",
      "am.r2.transport": "NDJSON 이벤트 · 턴마다 프로세스 실행",
      "am.r2.bestfor": "여러 파일을 크게 고치는 작업과 긴 계획 수립",
      "am.r3.transport": "턴마다 한 번 실행 · stdin → stdout",
      "am.r3.resume": "이어서 실행하지 않음",
      "am.r3.bestfor": "빠른 수정과 많은 내용을 한 번에 읽어야 하는 작업",
      "am.r4.transport": "턴마다 한 번 실행 · stdin → stdout",
      "am.r4.bestfor": "Google Antigravity CLI를 쓰는 작업",
      "am.r5.transport": "일반 stdout · 화면 없는 채팅",
      "am.r5.bestfor": "API 키나 CLI 로그인으로 편집기 없이 Kiro를 쓰는 작업",
      "am.r6.transport": "JSON 이벤트 · 턴마다 프로세스 실행",
      "am.r6.bestfor": "OpenCode에서 모델 제공사를 바꿔 가며 쓰는 작업",
      "am.r7.transport": "JSONL 이벤트 · 턴마다 프로세스 실행",
      "am.r7.bestfor": "CLI 하나로 Anthropic, OpenAI, Gemini, Bedrock 모델을 쓰는 작업",
      "am.r8.transport": "JSONL 이벤트 · 턴마다 프로세스 실행",
      "am.r8.bestfor": "Prime Agent 구독이나 모델 제공사 API 키를 쓰는 작업",
      "who.title": "이런 분께 맞습니다",
      "who.c1.h": "혼자 일하는 개발자",
      "who.c1.b": "작은 카드를 많이 적어 두고 밤새 실행할 수 있습니다. Mac에서는 에이전트가 일하는 동안 컴퓨터가 잠들지 않게 합니다.",
      "who.c2.h": "팀",
      "who.c2.b": "버그 수정, 문서 정리, 마이그레이션을 동시에 진행합니다. 기획자도 같은 보드에서 요청을 넣고 결과를 승인합니다.",
      "who.c3.h": "에이전트를 비교하는 분",
      "who.c3.b": "같은 일을 서로 다른 에이전트에게 맡기고, 각자의 작업 공간에서 나온 결과를 나란히 비교할 수 있습니다.",
      "cta.title": "먼저 카드 네 개가 끝나는 과정을 보세요.",
      "cta.sub": "데모는 계정 없이 내 컴퓨터에서 실행되며, 끝난 뒤에 지워도 됩니다.",
      "cta.b1": "시작하기",
      "cta.b2": "문서 읽기",
      "cta.meta1": [link("openai/symphony", "https://github.com/openai/symphony"), "에서 포크했습니다"],
      "cta.meta2": [link("Textual", "https://textual.textualize.io"), "로 만들었습니다"],
      "foot.desc": "OpenAI Symphony 참조 구현의 포크입니다. 여덟 가지 AI 코딩 에이전트를 칸반 보드 하나에서 실행합니다.",
      "foot.project": "프로젝트",
      "foot.community": "커뮤니티",
      "foot.madewith": [link("Stitch", "https://stitch.withgoogle.com"), "로 디자인했고 GitHub Pages에서 제공합니다"]
    }
  };

  // Segment kind -> [tag, className]. Unknown kinds are rejected.
  const SEGMENTS = {
    code: ["code", "code"],
    agent: ["span", "agent"],
    accent: ["span", "accent"],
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

  function each(selector, visit) {
    Array.prototype.forEach.call(document.querySelectorAll(selector), visit);
  }

  // `name.png` is the English picture, `name.ko.png` the Korean one.
  function shotSource(base, lang) {
    return base + (lang === "ko" ? ".ko" : "") + ".png";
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
    each("[data-i18n-label]", function (node) {
      node.setAttribute("aria-label", dict[node.getAttribute("data-i18n-label")]);
    });
    each("[data-i18n-alt]", function (node) {
      node.alt = dict[node.getAttribute("data-i18n-alt")];
    });
    each("img[data-shot-base]", function (node) {
      node.src = shotSource(node.getAttribute("data-shot-base"), lang);
    });
    each("[data-demo-link]", function (node) {
      node.href = "demo/?lang=" + lang;
    });
    // On a phone each table row becomes a block; its cells carry their heading.
    each("table.stack", function (table) {
      const heads = table.querySelectorAll("thead th, thead td");
      const rows = table.tBodies[0].rows;
      for (let r = 0; r < rows.length; r++) {
        for (let c = 1; c < rows[r].cells.length; c++) {
          rows[r].cells[c].setAttribute("data-label", heads[c].textContent);
        }
      }
    });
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

  // ---------- Copy buttons ----------
  each("[data-copy]", function (button) {
    const source = document.getElementById(button.getAttribute("data-copy"));
    let timer = 0;
    function say(key) {
      button.textContent = I18N[current][key];
      clearTimeout(timer);
      timer = setTimeout(function () { button.textContent = I18N[current]["qs.copy"]; }, 2000);
    }
    button.addEventListener("click", function () {
      const copied = navigator.clipboard
        ? navigator.clipboard.writeText(source.textContent)
        : Promise.reject(new Error("no clipboard"));
      copied.then(function () { say("qs.copied"); }, function () {
        // Blocked clipboard: select the commands so the usual shortcut works.
        window.getSelection().selectAllChildren(source);
        say("qs.copyFailed");
      });
    });
  });

  // ---------- Web board tabs ----------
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
    shot.setAttribute("data-shot-base", tab.getAttribute("data-shot-name"));
    shot.setAttribute("data-i18n-alt", tab.getAttribute("data-alt-key"));
    shot.src = shotSource(tab.getAttribute("data-shot-name"), current);
    shot.alt = I18N[current][tab.getAttribute("data-alt-key")];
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
