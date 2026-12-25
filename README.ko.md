# oh-my-symphony

**[English](README.md) | 한국어**

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE)
[![Python: 3.12+](https://img.shields.io/badge/Python-3.12%2B-3776AB.svg)](https://www.python.org/)
[![Tests](https://github.com/cskwork/oh-my-symphony/actions/workflows/tests.yml/badge.svg)](https://github.com/cskwork/oh-my-symphony/actions/workflows/tests.yml)

Symphony는 칸반 보드의 티켓을 AI 코딩 에이전트가 처리할 작업 큐로 바꿉니다.
티켓마다 별도의 `git worktree`에서 원하는 에이전트(Codex, Claude Code, Gemini,
AGY/Antigravity, Kiro, OpenCode, Pi, Prime Agent, 또는 Agent Client Protocol을
쓰는 아무 에이전트)가 실행되며, 진행 상황은 터미널 TUI나 로컬 웹 보드에서
확인합니다. 티켓은 기본적으로 저장소 안의 Markdown 파일이며 Linear와 Jira도 지원합니다.

![Symphony 인박스 워크스페이스](docs/inbox-ui-screenshot.ko.png)

![Symphony 웹 보드](docs/admin-ui-screenshot.ko.png)

[OpenAI의 Symphony 레퍼런스 구현](https://github.com/openai/symphony)을 포크했습니다.
전체 설명: **[docs/reference.md](docs/reference.md)**(영문).
사이트: **[cskwork.github.io/oh-my-symphony](https://cskwork.github.io/oh-my-symphony/)** ·
설치 없이 브라우저에서 보는 웹 데모: **[cskwork.github.io/oh-my-symphony/demo](https://cskwork.github.io/oh-my-symphony/demo/?lang=ko)**.

## 왜 필요한가

코딩 에이전트 여러 개를 동시에 돌리면 보통 터미널이 여러 개 생기고, 에이전트들이
같은 체크아웃을 수정하며, 누가 무엇을 하는지 기록이 남지 않습니다. Symphony는
티켓마다 브랜치와 worktree를 따로 주고, 선택한 에이전트 CLI에 맡기며, 실행 상태를
로컬 DB에 보관해 재시작해도 같은 티켓을 두 번 시작하지 않고, 레인 완료 여부를
에이전트가 아닌 사용자 스크립트가 판정하게 할 수 있습니다.

## 동작 방식

```mermaid
flowchart LR
  B["트래커<br/>파일 보드 (kanban/*.md) · Linear · Jira<br/>src/symphony/trackers/"] -->|폴링| O["오케스트레이터<br/>src/symphony/orchestrator/"]
  O <-->|"리스 · 재시도 · 일시정지"| R[("SQLite (WAL)<br/>run_registry.py")]
  O -->|"after_create 훅"| W["티켓별 git worktree<br/>symphony/ID 브랜치"]
  O -->|"build_backend(agent.kind)"| A["에이전트 백엔드<br/>내장 CLI 8종 · agent.profiles<br/>(format: text 또는 acp)<br/>src/symphony/backends/"]
  A -->|실행 위치| W
  W -->|"다음 레인으로 이동"| V{"verify: 명령<br/>exit 0?"}
  V -->|"예"| B
  V -->|"아니오: Verify Failure 기록, 되돌림"| W
  O --> UI["TUI (Textual) · 웹 보드<br/>/api/v1/* (aiohttp)"]
```

**핵심 결정**

- **팩토리 하나, 에이전트 여럿.** [`src/symphony/backends/__init__.py`](src/symphony/backends/__init__.py)의
  `build_backend`가 `agent.kind`로 어댑터를 고릅니다. `agent.profiles`로 일반
  텍스트 CLI(`format: text`)나 ACP 에이전트(`format: acp`)를 Python 없이 추가합니다.
- **컨테이너가 아닌 git worktree로 격리.** [`scripts/symphony-setup-worktree.sh`](scripts/symphony-setup-worktree.sh)가
  각 워크스페이스를 `symphony/<ID>` 브랜치에 붙입니다.
- **완료는 스크립트가 판정.** 티켓이 레인을 떠날 때 `verify:` 명령이 실행되고,
  0이 아니면 되돌립니다([`workflow/verify.py`](src/symphony/workflow/verify.py)).
- **지속되는 실행 리스.** [`run_registry.py`](src/symphony/orchestrator/run_registry.py)가
  SQLite(WAL) 리스와 재시도·일시정지·예산 플래그를 재시작 후에도 유지합니다.
- **작은 코어, 선택 구성요소.** PM Workspace, 운영자 채팅, 앱 릴리스 계약은
  [`packages/`](packages/) 아래 별도 배포본입니다.

모듈 지도: [docs/architecture.md](docs/architecture.md). 결정 기록: [docs/adr/](docs/adr/).

## 설치

Python 3.12 이상과 Git이 필요합니다. PyPI에는 없으므로 GitHub나 체크아웃에서
설치합니다.

```bash
uv tool install git+https://github.com/cskwork/oh-my-symphony   # 도구로 설치
# 또는 체크아웃에서
git clone https://github.com/cskwork/oh-my-symphony.git && cd oh-my-symphony
python3 -m venv .venv && source .venv/bin/activate
python -m pip install -e .
```

**선택 구성요소**는 체크아웃에서 코어 옆에 설치합니다.

| 패키지 | 추가 기능 | 설치 |
|--------|-----------|------|
| `packages/pm` | PM Workspace, `symphony pm` | `python -m pip install ./packages/pm` |
| `packages/chat` | 웹 운영자 채팅과 intent 카드 | `python -m pip install ./packages/chat` |
| `packages/release` | 앱 릴리스 계약, `symphony release` | `python -m pip install ./packages/release` |

`uv tool`이라면 `uv tool install . --with ./packages/pm`(패키지마다 `--with`
하나)을 실행합니다. 패키지가 없으면 해당 명령은 설치 안내를 출력하고 2로 종료합니다.

그다음 [에이전트 CLI](docs/reference.md#install-and-agent-clis)를 하나 이상
`$PATH`에 둡니다: `codex`, `claude`, `gemini`, `agy`, `kiro-cli`, `opencode`, `pi`, `prime-agent`.

## 에이전트 없이 써 보기

```bash
symphony demo --lang ko       # 출력된 보드 주소를 엽니다
```

임시 폴더에 작은 예제 프로젝트를 만들고 티켓 네 개를 실행합니다. Claude나
Codex 대신 정해진 스크립트를 따르는 에이전트가 작업하므로, 모델을 호출하지
않고 계정도 필요하지 않습니다. 나머지는 실제로 동작합니다. 워크트리를 만들고,
테스트를 실행하고, `verify:` 게이트가 잘못된 첫 시도를 돌려보내고, 브랜치를
병합합니다. 티켓 하나는 인박스에서 사용자의 결정을 기다립니다. 터미널에는
보드 주소와 티켓이 이동한 기록만 한 줄씩 나옵니다. 자세한 로그는 데모 폴더의
`demo.log`에 남고, `--verbose`를 지정하면 터미널에 나옵니다. `--path DIR`을
지정하면 폴더를 유지하고, `--tui`를 지정하면 터미널 보드도 엽니다.

## 5분 빠른 시작

**`oh-my-symphony` 체크아웃 안에서 티켓을 실행하지 마세요.** doctor와 시작
과정은 Symphony 자체 저장소의 `WORKFLOW.md`를 거부합니다.

**1. 프로젝트를 만듭니다.** `WORKFLOW.md`, `AGENTS.md`, `kanban/.gitkeep` 세
파일을 커밋합니다. editable 설치에서는 기본 경로가 현재 디렉터리가 아니라
체크아웃 옆입니다.

```bash
symphony project create "My App"      # ./my-app; 경로 지정은 --path DIR
cd my-app
# 또는 기존 디렉터리 등록: symphony project add /path/to/dir --name "My App"
```

생성된 `WORKFLOW.md`는 약 20줄입니다. `defaults: standard`가 네 레인, 프롬프트,
worktree 훅, 에이전트별 명령 블록을 패키지 기본값으로 채우고, 직접 쓴 키가
우선합니다. `server.port`는 9999부터 비어 있는 레지스트리 포트입니다.

```yaml
---
defaults: standard
tracker:
  kind: file
  board_root: ./kanban
workspace:
  root: ~/symphony_workspaces/my-app
  reuse_policy: refresh
agent:
  kind: codex
  auto_merge_push_target: false
server:
  host: 127.0.0.1
  port: 9999
---

You are working on {{ issue.identifier }}: {{ issue.title }}.
```

**2. 에이전트와 완료 검사를 고릅니다.** `agent.kind`를 설정하고(예: `claude`),
필요하면 떠나는 레인을 키로 하는 `verify:` 블록을 추가합니다.

```yaml
verify:
  commands:
    "In Progress": python -m pytest -q
```

Claude 워커는 `--permission-mode acceptEdits`로 실행되므로 프로젝트가 허용하지
않으면 셸 명령이 거부됩니다. `.claude/settings.json`을 추가하고 커밋하세요(워커는
커밋된 트리의 worktree에서 실행됩니다).

```json
{"permissions": {"allow": ["Bash(python -m pytest:*)", "Bash(git merge-tree:*)"]}}
```

**3. 설정을 점검합니다.** `symphony doctor ./WORKFLOW.md`를 실행합니다
(`--run-verify`를 붙이면 verify 명령을 한 번씩 실행). 종료 코드 `0`은 FAIL 없음,
`1`은 FAIL 있음, `2`는 `WORKFLOW.md`를 불러오지 못함입니다. Claude에 Bash 허용
규칙이 없으면 doctor가 WARN을 냅니다.

**4. 티켓을 추가하고 실행합니다.**

```bash
symphony board new TASK-1 "Fix flaky pagination test" \
  --priority 2 --description "tests/test_pagination.py is flaky on CI."
symphony tui ./WORKFLOW.md             # 대화형 터미널
symphony service start ./WORKFLOW.md   # 또는 백그라운드 서비스; 보드 URL을 엽니다
```

폴링 한 번(30초) 안에 카드에 턴 수와 토큰이 붙은 초록 ●가 나타납니다. 에이전트가
`kanban/TASK-1.md`를 수정해 카드를 옮기고, verify 명령이 실패하면
`## Verify Failure`를 덧붙여 되돌립니다. 막힌 티켓은 `.symphony/needs.json`에
나열되고, `symphony board show TASK-1`이 이유를 출력합니다.

> **각 티켓 워크스페이스는 `symphony/<ID>` 브랜치의 `git worktree`입니다.**
> `agent.auto_merge_on_done`을 켜면 오케스트레이터가 Done에서 한 번 병합하므로
> 그 브랜치를 손으로 또 병합하지 마세요.

**프롬프트나 훅을 고치려면** `symphony eject prompts|hooks|all`을 씁니다. 패키지
기본값을 프로젝트에 복사하고 `WORKFLOW.md`가 그 파일을 가리키게 합니다(덮어쓰지
않음). **에이전트 CLI가 없나요?** [`symphony demo`](#에이전트-없이-써-보기)를 실행하세요.

## 명령

| 명령 | 하는 일 |
|------|---------|
| `symphony demo [--path DIR] [--port N] [--lang en\|ko] [--tui] [--verbose]` | 스크립트 에이전트로 실행하는 예제 프로젝트 (모델 호출 없음) |
| `symphony project create\|add\|list\|start\|stop\|status\|remove` | 프로젝트 서비스 등록·실행 (`--with-skill`은 운영자 skill 복사) |
| `symphony hub` | 멀티 프로젝트 허브 (기본 `127.0.0.1:8787`) |
| `symphony doctor [WORKFLOW] [--run-verify]` | `WORKFLOW.md` 사전 점검 |
| `symphony eject [prompts\|hooks\|all] [WORKFLOW]` | 기본 프롬프트·훅을 프로젝트로 복사해 편집 |
| `symphony board init\|ls\|new\|mv\|update\|show\|graph` | 검증되는 파일 보드 티켓 도구 |
| `symphony tui [WORKFLOW]` | 오케스트레이터 + 터미널 칸반 TUI |
| `symphony [WORKFLOW]` | 헤드리스 오케스트레이터, 웹 보드와 `WORKFLOW-PROGRESS.md` 포함 |
| `symphony service start\|stop\|restart\|status\|logs` | 관리형 백그라운드 오케스트레이터 |
| `symphony runs [WORKFLOW]` | 최근 실행 시도 |
| `symphony factory init\|sync\|start` | 자율 개발 팩토리 |
| `symphony pm demo` | PM Workspace 데모 (`packages/pm` 필요) |
| `symphony release check` | 앱 릴리스 증거 검증 (`packages/release` 필요) |

## 0.30의 새 기능

- **`DESIGN.md` 기반 Operate-mode 웹 UI:** 10개 전체 뷰(`Inbox`, `Board`, `Chat`, `Preview`, `Run history`, `Stats`, `Artifacts`, `Workflow`, `Git`, `Settings`)를 평면 헤어라인 서피스, `light dark` 시맨틱 토큰, 인라인 SVG 아이콘, 한/영 완전 대응으로 개편하고 [cskwork/design-baseline](https://github.com/cskwork/design-baseline)과 연결.
- **기본 시작 화면 `#/inbox` 의사결정 워크스페이스:** 2단 트리아지 큐(`결정이 필요한 티켓`, `에이전트 작업 중`, `최근 완료`), 한국어 IME 안전한 빠른 요청 입력기, 색상 구분 **변경 사항 (diff)** 접이식 보기, **변경 요청** 인라인 피드백 폼, 실행 중 워커 **실시간 활동** 타임라인 추가.
- **키보드 중심 탐색 및 모바일 하단 바:** 사이드바 `검색… ⌘K` 커맨드 팔레트 버튼, `1–9`/`0` 화면 단축키, 인박스 단일 키 트리아지(`a`/`c`/`d`/`b`), 상단 중앙 비간섭 토스트, 모바일 하단 4탭 바(`Inbox`, `Board`, `Chat`, `More`)와 `>= 44px` 터치 영역 적용.

자세한 변경 내역: [CHANGELOG.md](CHANGELOG.md).

## 기능

티켓별·레인별·장애 조치 [에이전트 라우팅](docs/reference.md#agent-backends);
파일·Linear·Jira 트래커; 웹 보드와 TUI(보드를 외부에 노출하기 전에
[Reverse proxy, tunnels, and API token](docs/reference.md#reverse-proxy-tunnels-and-api-token)을 읽으세요);
`default`와 `deep` [레인 프리셋](docs/PIPELINE.md); 자율 개발 팩토리
(`symphony factory init|start`). Superdesign 브라우저 게이트에는 Node.js 18+,
`@playwright/cli`(`npm install -g @playwright/cli@latest`), `playwright-cli install --skills`가
필요합니다. [팩토리 가이드](src/symphony/templates/project/skills/symphony-skill/reference/factory.md)를 참고하세요.

## 문서

[레퍼런스](docs/reference.md)(설정, 명령, API, 주의사항),
[디자인 기준(영문)](DESIGN.md), [아키텍처](docs/architecture.md), [v1.0 계획과 현황](docs/prd/v1.0-lean-core.md),
[운영자 skill](src/symphony/templates/project/skills/symphony-skill/),
[CHANGELOG.md](CHANGELOG.md).

## 기여

PR은 `dev`를 대상으로 합니다. [CONTRIBUTING.md](CONTRIBUTING.md)에 설치(코어와
세 패키지, `npm ci --prefix packages/pm`)와 필수 검사(`python -m pytest -q`,
`ruff`, `symphony-pyright`)가 있습니다.

## 테스트

최신 `main` CI 검증(2026-11-25, [GitHub Actions Tests run 45496133601](https://github.com/cskwork/oh-my-symphony/actions/runs/45496133601)):
`Python 3.12`, `Core wheel without PM`, `Windows lifecycle` 작업이 모두 통과했습니다.
`v0.30.3` UI 변경 이후 로컬 타깃 검증(macOS, Python 3.12):

| 검사 | 결과 | 범위 |
|---|---|---|
| `node --test tests/pm_ui.test.mjs` | 242 passed, 0 failed | PM 프런트엔드 및 공유 `showToast` VM 테스트 |
| `SYMPHONY_BROWSER_E2E=1 pytest tests/test_web_browser_e2e.py -q` | 9 passed | Playwright Chromium UI E2E (데스크톱 + 390px 모바일) |
| `ruff check src tests packages/pm packages/chat packages/release` | 통과 | 코어 및 선택 패키지 린트 |
| `pytest tests/test_landing_page_contract.py tests/test_cli_main_routing.py tests/test_i18n.py tests/test_web_static_contract.py -q` | 72 passed | 정적 UI, i18n, CLI 라우팅, 랜딩 페이지 계약 테스트 |

## 제한 사항

- 아직 PyPI에 없습니다. GitHub나 체크아웃에서 설치하며, 선택 패키지도
  체크아웃에서 설치합니다.
- Windows는 Git Bash가 필요하고, 일부 수명 주기 동작은 Windows CI 작업으로만
  검증됩니다. ACP 에이전트는 Windows에서 검증되지 않았습니다.
- Linear·Jira 보드는 브라우저에서 읽기 전용이고, 브라우저 E2E 테스트는
  선택 실행입니다(`SYMPHONY_BROWSER_E2E=1`).

## 라이선스

[Apache 2.0](LICENSE). OpenAI의 [Symphony](https://github.com/openai/symphony)를
기반으로 합니다. [NOTICE](NOTICE)를 참고하세요. TUI는
[Textual](https://textual.textualize.io)을 사용합니다.
