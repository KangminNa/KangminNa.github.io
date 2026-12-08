---
title: "GitHub 주간 트렌딩 2026-12-08: 주간 트렌딩 15곳 중 AI 에이전트 도구 8곳의 컨셉과 README 정리"
description: "2026년 12월 8일 GitHub 주간 트렌딩 15곳 중 AI 에이전트 도구 8곳(Orca, Infisical 등)이 무엇을 하는지 README로 확인하고 공통 흐름을 정리합니다."
pubDate: 2026-12-08
tags: [github-trending, ai-agent, open-source, llm]
draft: false
---

이번 주 GitHub 주간 트렌딩 15곳 중 AI 에이전트 도구 8곳을 골랐습니다. 에이전트를 여러 개 굴리는 IDE, 에이전트가 읽는 디자인 문서와 스킬, 에이전트에게 비밀값을 넘기지 않는 보안 플랫폼, 모델을 로컬에서 돌리거나 고치는 도구가 모였습니다.

기준은 2026-12-08에 읽은 [주간 트렌딩](https://github.com/trending?since=weekly) 페이지입니다. 별 개수와 주간 증가분은 그 페이지에서 읽은 값이고, 설명은 각 저장소의 README를 직접 읽고 요약했습니다. 읽지 못한 내용은 쓰지 않았고, 언어 비율은 확인하지 못해 적지 않았습니다.

그날 페이지에는 15곳이 올라 있었습니다. 페이지 순위로 자른 상위 8곳이 아니라, 그중 AI 에이전트 주변 도구라고 제가 판단한 8곳을 골랐고, 표는 이 8곳끼리 주간 증가분이 큰 순서입니다. 나머지 7곳(anthropics/formal-math, basalt, bitcoin, omlx, crossdesk, autoclip, cursor/plugins)은 주제가 달라 뺐습니다.

글은 요약 표, 저장소별 정리, 공통 흐름 네 가지, 한계 순서입니다.

## 요약 표: 별은 많고 주제는 한쪽으로 몰렸다

트렌딩 15곳 중 AI 에이전트 관련 8곳을 골라 주간 증가분 큰 순으로 정렬했습니다. 별은 전체 개수, 주간은 이번 주 증가분입니다.

| 저장소 | 별 | 주간 | 라이선스 | 한 줄 설명 |
|---|---|---|---|---|
| [stablyai/orca](https://github.com/stablyai/orca) | 165,546 | +15,894 | MIT | 코딩 에이전트를 병렬로 굴리는 에이전트 IDE |
| [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) | 137,240 | +6,680 | MIT | 브랜드 디자인 시스템을 정리한 DESIGN.md 모음 |
| [cathrynlavery/diagram-design](https://github.com/cathrynlavery/diagram-design) | 80,669 | +4,403 | MIT | 다이어그램 54종을 HTML+SVG로 그리는 스킬 |
| [mvanhorn/last30days-skill](https://github.com/mvanhorn/last30days-skill) | 82,215 | +3,959 | MIT | 여러 플랫폼을 가로질러 주제를 조사하는 스킬 |
| [p-e-w/heretic](https://github.com/p-e-w/heretic) | 46,353 | +2,245 | AGPL-3.0 | 학습 없이 언어 모델을 수정하는 도구 |
| [andrewyng/openworker](https://github.com/andrewyng/openworker) | 22,036 | +2,146 | MIT | 데스크톱 AI 동료 앱과 에이전트 SDK |
| [magnitudedev/magnitude](https://github.com/magnitudedev/magnitude) | 12,520 | +2,079 | Apache-2.0 | GPU·RAM·SSD에 모델을 나눠 돌리는 추론 엔진 |
| [Infisical/infisical](https://github.com/Infisical/infisical) | 33,300 | +1,977 | MIT (ee 디렉터리 제외) | 시크릿·인증서·접근·AI 에이전트 보안 플랫폼 |

## 저장소별 정리

### Orca는 에이전트 여러 개를 한 화면에서 굴리는 IDE다

[Orca](https://github.com/stablyai/orca)는 본인이 가진 Claude Code나 Codex 구독으로 에이전트 "봇"을 여러 개 돌리는 에이전트 IDE입니다. 터미널에서 도는 CLI 에이전트면 Orca 안에서도 돈다고 README에 적혀 있습니다. 데스크톱(macOS, Windows, Linux), 모바일 앱, 원격 런타임을 지원합니다.

풀려는 문제는 에이전트를 동시에 여러 개 돌릴 때 생기는 충돌과 관리 부담입니다. 핵심 기능은 다음과 같습니다.

- Parallel Worktrees: 작업마다 격리된 환경(git worktree)을 만들어 에이전트끼리 간섭하지 않게 합니다.
- Orchestrate Agents: 큰 일을 에이전트 하나에 맡기면 그 에이전트가 일을 쪼개 워커 에이전트를 각자의 작업공간에서 시작하고 결과를 모아 줍니다.
- Orca Bots: Slack, Linear, GitHub에서 봇에게 버그 수정을 맡기고 테스트된 PR을 받습니다. 봇의 성격과 기억은 SOUL.md, MEMORY.md 같은 일반 Markdown 파일입니다.
- Review AI Output: diff의 특정 줄에 메모를 남겨 에이전트에게 되돌려 보냅니다.
- Run Anywhere: SSH 호스트나 클라우드 VM에서 돌려, 노트북이 잠들어도 에이전트가 계속 돕니다.

쓰는 방식은 데스크톱 앱을 내려받아(`brew install --cask stablyai/orca/orca`) 쓰던 에이전트를 붙이는 것입니다.

### awesome-design-md는 디자인 시스템을 에이전트가 읽는 문서로 바꾼다

[awesome-design-md](https://github.com/VoltAgent/awesome-design-md)는 이름난 사이트의 디자인 시스템을 분석해 `DESIGN.md`로 모아 둔 저장소입니다. README는 DESIGN.md를 "AI 에이전트가 읽고 일관된 UI를 만드는 일반 텍스트 디자인 시스템 문서"로 설명합니다. 빌드 방법을 알려 주는 AGENTS.md와 짝을 이루는, 어떻게 보여야 하는지를 알려 주는 파일입니다.

풀려는 문제는 에이전트가 만든 UI가 매번 다른 분위기가 되는 것입니다. 핵심은 다음과 같습니다.

- 파일 하나가 아홉 칸으로 구성됩니다. 분위기, 색상 역할, 타이포그래피, 컴포넌트, 레이아웃, 깊이, Do와 Don't, 반응형, 에이전트용 프롬프트 가이드입니다.
- 사이트마다 `preview.html`과 `preview-dark.html`이 함께 있어 색과 글꼴 규칙을 눈으로 볼 수 있습니다.
- AI·LLM 플랫폼, 개발자 도구, 핀테크, 자동차 같은 분류로 사이트가 나뉘어 있습니다.
- 원하는 사이트의 DESIGN.md를 요청할 수 있습니다.

쓰는 방식은 마음에 드는 사이트의 DESIGN.md를 프로젝트 루트에 복사하고 에이전트에게 "이 문서대로 페이지를 만들어 줘"라고 말하는 것입니다. README는 이 파일들이 공개된 사이트의 CSS 값에서 뽑은 것이고 소유권을 주장하지 않는다고 밝힙니다.

### last30days-skill은 사람들이 실제로 반응한 것을 모아 브리프로 만든다

[last30days-skill](https://github.com/mvanhorn/last30days-skill)은 주제 하나를 Reddit, X, YouTube, TikTok, Hacker News, Polymarket 등에서 병렬로 찾아 한 편의 브리프로 합치는 에이전트 스킬입니다. 검색 결과를 편집자가 아니라 추천 수, 좋아요, 조회수, 예측시장 배당처럼 사람들의 반응으로 점수 매긴다는 점이 컨셉입니다.

풀려는 문제는 에이전트의 학습 데이터가 커뮤니티가 이미 알아낸 것보다 몇 달 늦다는 것입니다. 핵심 기능은 다음과 같습니다.

- 키 없이도 Reddit, HN, Polymarket, GitHub이 바로 되고, 처음 실행할 때 설정 마법사가 X, YouTube 등을 열어 줍니다. X는 토큰이나 브라우저 로그인이 필요하고, 일부 출처는 별도 키와 요금이 듭니다.
- 같은 사건을 여러 플랫폼에서 다룬 글을 한 묶음으로 합칩니다.
- 회사 이름을 주면 특허 출원과 채용 페이지에서 아직 발표되지 않은 움직임의 단서를 찾습니다.
- 주제 없이 "지금 뜨는 것"을 물으면 속도순으로 주제 5~10개를 뽑는 발견 모드가 있습니다.

쓰는 방식은 Claude Code라면 `/plugin marketplace add mvanhorn/last30days-skill`와 `/plugin install last30days`로 설치하고 `/last30days 주제`를 부르는 것입니다. Codex, Cursor 등은 `npx skills add mvanhorn/last30days-skill -g`로 설치합니다. 분석 단계에서 환경 변수에 있는 모델 키로 주제와 발췌문을 보내 점수를 매길 수 있다고 README가 밝히므로, 쓰기 전에 Data handling 절을 읽는 편이 좋습니다.

### diagram-design은 다이어그램을 파일 하나의 HTML+SVG로 그린다

[diagram-design](https://github.com/cathrynlavery/diagram-design)은 에이전트가 다이어그램을 "자체 완결형 HTML+SVG 파일 하나"로 그리게 하는 스킬입니다. 다이어그램 종류가 54가지이고, README는 "그림자 없음, Mermaid slop 없음"을 내세우며 편집 디자인 스타일을 씁니다.

풀려는 문제는 에이전트가 그린 다이어그램이 투박하고 브랜드와 어긋나는 것입니다. 핵심 기능은 다음과 같습니다.

- 요청을 말로 하면 에이전트가 종류를 고르고 계획을 밝힌 뒤 `.html` 파일 하나를 씁니다. 더블클릭으로 열립니다.
- 사이트 주소를 주면 그 사이트의 색과 글꼴을 가져와 이후 다이어그램에 맞춥니다.
- draw.io, Mermaid, Excalidraw, PlantUML 파일을 이 스타일로 다시 그리는 가져오기 명령과, 다이어그램을 SVG·PNG로 내보내는 명령이 있습니다.
- Cursor, Claude Code, Codex, Copilot, Gemini CLI 등 Agent Skills를 읽는 호스트에 설치됩니다.
- 기본 글꼴은 Google Fonts에서 불러오고 이것이 유일한 네트워크 요청입니다. 시스템 글꼴로 바꾸면 요청이 없습니다.

쓰는 방식은 `npx skills add cathrynlavery/diagram-design`으로 설치하고 (Claude Code는 플러그인 마켓플레이스로도 됩니다) "프론트엔드, 백엔드, DB, Redis가 있는 아키텍처 다이어그램을 만들어 줘"처럼 요청하는 것입니다.

### Heretic은 학습 없이 모델의 행동을 고치지만 보관 상태다

[Heretic](https://github.com/p-e-w/heretic)은 학습 없이 언어 모델을 수정하는 Python 도구입니다. 대조되는 예시 프롬프트와 점수 함수로 모델의 행동을 조정하며, 기본 동작은 검열(거부 응답) 제거입니다. 설정 파일을 바꾸면 군더더기 표현, 아첨, 유머, 응답 길이 같은 것도 줄이거나 바꿀 수 있습니다.

풀려는 문제는 모델 수정이 대형 연산 자원을 가진 곳만의 일이라는 것입니다. 핵심은 다음과 같습니다.

- 기본 방식은 임의 랭크 제거(ARA), 고전적인 방식은 방향성 제거(abliteration)이고, 매개변수는 Optuna로 최적화합니다.
- 거부율과 KL 발산 같은 점수를 쓰는 scorer 플러그인을 직접 쓸 수 있습니다.
- 처리한 모델을 Hugging Face에 올릴 때 재현 정보(`reproduce` 폴더와 `reproduce.json`)를 선택해 함께 올릴 수 있고, `heretic --reproduce`로 같은 모델을 다시 만듭니다. README는 환경이 원본과 완전히 같을 때 바이트 단위로 같은 모델을 만들 수 있다고 설명합니다. Heretic은 내보낸 가중치 파일의 해시를 원본과 대조하는데, 환경이 얼마나 비슷한지에 따라 같을 수도 다를 수도 있다고 README가 밝힙니다.
- RTX 3090에서 Qwen3-4B-Instruct-2507을 기본 설정으로 처리하면 30~40분 걸린다고 README가 밝힙니다.

쓰는 방식은 `pip install -U heretic-llm` 뒤 `heretic <모델 이름>`을 실행하는 것입니다. 주의할 점이 둘 있습니다. README 맨 위에 이 저장소가 보관(archived)됐다고 적혀 있고, 라이선스는 AGPL-3.0입니다. 검열을 제거한 모델은 용도에 책임이 따르므로 쓰기 전에 조건을 확인해야 합니다.

### OpenWorker는 일상 업무용 데스크톱 앱과 에이전트 SDK를 함께 낸다

[OpenWorker](https://github.com/andrewyng/openworker)는 두 가지를 묶어 냅니다. 하나는 조사, 문서 작성, 코드 검토, 여러 도구에 걸친 작업을 맡기는 데스크톱 앱입니다. 다른 하나는 같은 에이전트 루프를 자기 앱에 넣는 Harness SDK입니다. 앱은 오픈 베타입니다.

풀려는 문제는 에이전트에게 일을 맡기되 어디까지 허용할지를 사람이 정하는 것입니다. 핵심은 다음과 같습니다.

- 모델은 OpenAI, Anthropic, Gemini 등 클라우드 키나 Ollama 같은 로컬 모델 중에서 고릅니다.
- 위험하고 되돌릴 수 없는 작업은 어떤 모드에서도 사람 승인으로 올라가는 "하드 플로어"가 있습니다. 도구 호출마다 승인 기록이 남습니다.
- 명령을 NVIDIA OpenShell 샌드박스, macOS 샌드박스, Windows 로컬 계정으로 가둘 수 있습니다.
- Slack에서 @OpenWorker를 부르면 데스크톱에서 작업이 돌고 답이 스레드로 돌아옵니다. 반복 작업 예약도 됩니다.

쓰는 방식은 앱을 설치하고 모델 키를 넣은 뒤 작업 폴더를 지정해 "이 폴더의 회의록으로 한 장짜리 브리프를 만들어 줘" 같은 요청을 하는 것입니다. SDK는 `npm install @openworkerai/harness-sdk`로 받습니다. README는 Windows 빌드가 아직 코드 서명되지 않아 SmartScreen 경고가 뜬다고 밝힙니다.

### Magnitude는 GPU, RAM, SSD를 계층으로 써서 큰 모델을 로컬에서 돌린다

[Magnitude](https://github.com/magnitudedev/magnitude)는 모델을 GPU, RAM, SSD에 나눠 올려 보통의 Mac과 PC에서 돌리는 오픈소스 추론 엔진입니다. Apple Silicon, NVIDIA, AMD, Intel GPU, 또는 CPU만으로도 동작합니다.

풀려는 문제는 큰 오픈 모델이 GPU 메모리에 들어가지 않는다는 것입니다. README의 설명은 이렇습니다. 요즘 큰 모델은 전문가(expert) 수백 개로 나뉜 희소 MoE이고 토큰마다 5% 안팎만 켜집니다. 그래서 VRAM에는 공통 층과 가장 자주 쓰는 전문가를, RAM에는 그다음으로 자주 쓰는 전문가를, SSD에는 나머지를 두고 다음에 쓸 전문가를 미리 끌어 올립니다.

- 모델과 칩에 맞춰 커널을 자동으로 조정하고, 모델마다 맞는 추측 디코딩 초안 모델을 짝지어 줍니다.
- 에이전트 여러 개를 동시에 돌릴 때를 위해 KV 메모리를 유연하게 줄이고 늘리며 접두사 캐시를 공유합니다.
- 모델은 지원하는 계열의 GGUF 파일이면 되고, OpenAI 호환 API를 제공합니다.
- 클릭 한 번으로 Pi, OpenCode, Hermes, Codex, Claude Code 등에 연결됩니다.

쓰는 방식은 설치 프로그램을 받아 실행하면 기기를 점검해 맞는 모델을 추천받는 것입니다. 서버에서는 `curl -fsSL https://magnitude.dev/install.sh | sh`로 CLI만 설치합니다. SSD에서 읽기만 하므로 플래시 마모가 없다고 README가 밝히지만, 그 속도 이득은 이 글에서 직접 재지 않았습니다.

### Infisical은 시크릿 관리에 에이전트 접근 제어를 더했다

[Infisical](https://github.com/Infisical/infisical)은 시크릿, 인증서, 키, 특권 접근, AI 에이전트 접근을 한 플랫폼에서 다루는 오픈소스 보안 인프라입니다. 라이선스는 MIT이고, 유료 기능이 든 `ee` 디렉터리만 별도 라이선스가 필요합니다.

풀려는 문제는 여러 환경에 흩어진 비밀값과 인증서, 그리고 에이전트에게 실제 자격 증명을 쥐여 주는 위험입니다. 핵심은 다음과 같습니다.

- Secrets Management: 환경별 시크릿, 버전 관리, 교체(rotation), 일회성 동적 시크릿, Kubernetes 연동.
- Secret Scanning: 저장소 이력 전체를 훑고 `infisical scan install --pre-commit-hook`으로 비밀값이 든 커밋을 막습니다.
- Certificates, KMS, PAM: 인증서 발급과 갱신, 키 관리, 세션 녹화가 되는 특권 접근.
- Agent Vault: 에이전트의 요청이 프록시를 거쳐 가고, 실제 자격 증명은 네트워크 경계에서 프록시가 붙입니다. 에이전트가 프롬프트 주입을 당해도 샐 비밀이 없다는 설계입니다.

쓰는 방식은 Infisical Cloud에 가입하거나, 저장소를 clone해 `.env.example`을 `.env`로 복사한 뒤 `docker compose -f docker-compose.prod.yml up`으로 직접 띄우는 것입니다. 접근 묶음(Access Bundle)은 에이전트가 부를 서비스를 묶은 것이고, 그 묶음에 한정한 시간 제한 세션은 CLI나 API로 발급합니다. 에이전트가 보낸 모든 요청의 암호화된 기록은 본인의 Amazon S3 버킷에 남습니다.

## 공통 흐름 네 가지

**에이전트 병렬 운영.** Orca는 worktree로 격리해 에이전트를 나란히 돌리고, OpenWorker는 승인 단계와 샌드박스로 맡기는 범위를 정합니다. 에이전트를 쓰는 병목이 모델 성능에서 여러 개를 안전하게 굴리는 일로 옮겨 가고 있습니다.

**에이전트용 스킬과 문서.** awesome-design-md, last30days-skill, diagram-design은 모델을 바꾸지 않고 에이전트가 읽는 파일(DESIGN.md, SKILL.md)로 결과물의 품질을 맞춥니다. 세 곳 모두 설치가 한 줄이거나 파일 복사입니다.

**에이전트 안전과 시크릿.** Infisical의 Agent Vault는 에이전트에게 자격 증명을 아예 주지 않는 쪽으로 풉니다. OpenWorker의 하드 플로어와 감사 기록도 같은 방향입니다. 에이전트가 늘수록 권한과 비밀값을 어디서 끊을지가 설계의 중심이 됩니다.

**로컬 추론과 모델 수정.** Magnitude는 일반 PC에서 큰 모델을 돌리게 하고, Heretic은 받아 둔 모델의 행동을 고칩니다. 두 곳 모두 호스팅 API에 의존하지 않고 손안의 모델을 쓰려는 수요에 닿아 있습니다.

## 한계: 트렌딩은 별 증가 기준이라 품질 지표가 아니다

GitHub 주간 트렌딩은 별이 얼마나 빨리 늘었는지로 줄을 세웁니다. 이 글의 표는 그 15곳에서 고른 8곳을 주간 증가분으로 다시 정렬한 것이라 페이지의 순서와 다릅니다. 이 기준은 코드 품질, 안정성, 보안 검토 여부는 반영하지 않습니다. 이 글도 README를 읽고 정리했을 뿐 어느 도구도 직접 설치해 돌려 보지 않았습니다. README의 수치(Heretic의 처리 시간, Magnitude의 속도 주장)는 저장소의 주장이고 제가 검증한 값이 아닙니다.

또 Heretic처럼 이번 주 순위에 올랐지만 이미 보관 처리된 저장소가 있습니다. 쓰려는 도구가 있으면 별 개수보다 최근 커밋, 이슈 상황, 라이선스를 먼저 보세요. 에이전트에게 권한을 주는 도구라면 승인 단계와 샌드박스가 있는지부터 확인하는 편이 안전합니다.
