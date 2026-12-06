---
title: "Moida 4. AI는 DB를 어떻게 읽는가: /mcp와 다섯 겹의 읽기 제한"
description: "AI는 SQL 대신 /mcp의 도구로만 읽는다. 토큰이 요청자가 되고, 보이는 도구만 받고, Query가 SQL에서 거르는 순서와 에이전트 읽기 제한"
pubDate: 2026-12-06
tags: [moida, mcp, security, ai-agent]
draft: false
---

[지난 글](/blog/moida-03-postgres/)에서 원본을 Postgres 하나에 두기로 한 이야기를 했습니다. 그러면 질문이 하나 남습니다. **그 서버에 붙는 AI는 무엇이든 읽을 수 있는가?**

옵시디언 LiveSync는 종단 간 암호화로 서버에게서 내용을 가렸습니다. 서버가 아무것도 모르면 새어 나갈 것도 없습니다. Moida는 그렇게 할 수 없었습니다. 서버가 공개 여부와 사람이 고친 칸을 판단해야 하니까요. 그래서 거꾸로 갔습니다. **서버가 내용을 보고, 읽는 쪽마다 거른 것만 내준다.**

## /mcp로 읽는다는 것

Moida에서 AI는 DB에 SQL을 보내지 못합니다. 내 Claude Code도, 러너의 에이전트도 서버의 `/mcp` 주소 하나에 MCP(Model Context Protocol)로 붙어서, 서버가 열어 준 **도구**를 부르는 것만 할 수 있습니다. 도구는 "세션 하나 읽기(`get_session`)", "세션 찾기(`search_sessions`)"처럼 이름과 입력 모양이 정해진 함수입니다.

AI가 세션 하나를 읽을 때 지나는 순서는 이렇습니다.

![/mcp로 읽는다는 것](./mcp-read.png)

**1~2. 토큰이 요청자가 된다.** 요청마다 `Authorization` 머리글의 토큰을 풀어 요청자(Actor)를 만듭니다. 토큰은 두 종류입니다.

![/mcp에 들어오는 토큰은 두 종류](./tokens.png)

| 토큰 | 누가 | 권한 |
|---|---|---|
| 기기 토큰 | `moida connect`로 연결한 내 Claude Code · Codex, 러너 | 연결할 때 받은 권한 (`read_public` · `read_all` · `upload` …) |
| 작업 토큰 | 러너가 띄운 에이전트 | 그 일 하나. 호출마다 일이 아직 살아 있는지 서버가 확인한다 |

둘 다 아니면 401입니다. 같은 토큰으로 REST API(`/api/...`)를 부르면 로그인하지 않은 방문자로 취급됩니다. AI가 쓰는 길은 `/mcp` 하나뿐입니다.

**3. 보이는 도구만 받는다.** MCP 클라이언트는 처음에 `tools/list`로 "어떤 도구가 있나"를 묻습니다. 서버는 그 요청자가 쓸 수 있는 도구만 목록에 넣습니다 (`McpEndpoint`, 줄인 것).

```ts
const visible = tools.filter((t) => actor.mayUseTool(t.name) && t.allows(actor));
server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: visible.map(...) }));
```

`mayUseTool`은 작업 토큰에 봉인된 "이 일이 쓸 수 있는 도구 목록"이고, `allows`는 도구마다 정해 둔 권한입니다. `get_session`은 이렇게 선언돼 있습니다.

```ts
class GetSessionTool extends BaseTool {
  readonly name = 'get_session';
  readonly scope = Actor.READ_PUBLIC;   // 공개 읽기 권한이 있거나
  override readonly orScope = Actor.READ_ALL; // 전체 읽기 권한이 있으면 열린다
  readonly readOnly = true;
  readonly inputSchema = { properties: { session_id: { type: 'string', format: 'uuid' } } };
}
```

AI는 목록에 없는 도구가 있다는 것조차 모릅니다.

**4. 부를 때 한 번 더 확인한다.** `tools/call`이 오면 목록을 믿지 않고 도구 · 권한을 다시 봅니다. 그다음 에이전트 훅의 문(gate)을 지납니다. 관리자가 "이 도구는 이 입력이면 막기 / 승인 받기"를 걸어 둔 경우입니다.

```ts
if (!tool || !actor.mayUseTool(tool.name)) throw new Forbidden('tool', `${name} 도구가 없어요`);
if (!tool.allows(actor)) throw new Forbidden(tool.scope);
if (this.gate) await this.gate(actor, tool.name, args);
const answer = await tool.handle(actor, args, site);
```

**5~6. 도구는 Query에 요청자를 넘기고, Query가 SQL에서 거른다.** 도구는 직접 SQL을 쓰지 않고 `SessionQuery`를 부릅니다. Query는 Actor 없이는 부를 수 없게 만들어 두었습니다. 아래 `find`의 WHERE가 마지막 문입니다.

결과는 JSON 글로 돌아갑니다. AI가 받는 것은 표의 행이 아니라 Query가 만든 응답 모양(View)이라, 표에 칸이 늘어도 AI에게 새는 칸은 없습니다.

## 에이전트가 마음대로 읽지 못하게: 다섯 겹

읽는 순서를 봤으니, 그 사이사이에 걸린 장치를 모아 보면 다섯 겹입니다.

![에이전트가 마음대로 읽지 못하게: 다섯 겹](./five-layers.png)

**1. AI는 DB에 닿지 않는다.** 위에서 본 대로 `/mcp`의 도구로만 읽고, REST에서는 방문자입니다.

**2. 모든 읽기는 요청자(Actor)를 받는다.** Query는 Actor 없이 부를 수 없고, 비공개는 쿼리 안에서 거릅니다.

```ts
// 볼 수 있는 세션 행 하나 (휴지통 · 다른 공간 · 비공개 제외)
private async find(actor: Actor, id: string): Promise<SessionRow> {
  const [row] = await this.sql`
    SELECT s.* FROM vault.sessions s JOIN vault.nodes n ON n.id = s.node_id
    WHERE s.node_id = ${id} AND s.space_id = ${actor.spaceId} AND n.deleted_at IS NULL
      ${actor.mayRead(id) ? this.sql`` : this.visibleTo(actor, 's.visibility')}`;
  if (!row) throw new NotFound('세션을 찾을 수 없어요');
  return row;
}
```

볼 수 없는 세션은 **없는 세션과 똑같이** 답합니다. "권한이 없다"고 답하면 그 id가 있다는 사실이 새기 때문입니다. 검색도 공개 여부를 거른 **뒤에** 순위와 개수를 셉니다. 먼저 세면 "결과 12개 중 3개만 보임"에서 비공개의 존재가 드러납니다.

**3. 토큰마다 권한이 다르다.** 내 컴퓨터의 AI 도구는 기기 토큰에 받은 권한(`read_public` · `read_all` · `upload` …)만큼 읽습니다.

**4. 에이전트는 일 하나짜리 토큰으로 들어온다.** 러너의 에이전트는 러너의 기기 토큰을 받지 못하고, 일을 빌릴 때 그 일 하나에 묶인 작업 토큰을 받습니다.

```ts
class AgentActor extends Actor {
  constructor(
    spaceId: string,
    agentId: string,
    readonly taskId: string,              // 이 일 하나
    private readonly scopes: ReadonlySet<string>,  // 그 에이전트에 정해 둔 권한
    private readonly reads: ReadonlySet<string>,   // 이 일에만 따로 허락한 id (사람이 고른 재료)
    private readonly tools: ReadonlySet<string> | null, // 이 일이 쓸 수 있는 도구
  ) { ... }
}
```

토큰은 서버 키로 봉인해서 위조할 수 없고, 저장하지 않으며, 호출마다 그 일이 아직 살아 있는지 확인합니다. 일이 끝나면 토큰도 끝납니다. `reads`로 허락한 id는 목록 · 검색 · 그래프에는 나오지 않고, **그 id로 하나를 읽을 때만** 열립니다. 사람이 "이 세션을 참고해" 하고 준 것만 읽고, 그 옆의 것을 뒤지지는 못합니다.

**5. 원문은 그 일을 쥔 러너만.** 세션 원문(대화 전체)은 세션 노트를 쓰는 일을 빌려 간 러너만 `read_transcript`로 받습니다. 다른 표나 이벤트에 복사하지 않아서, 휴지통에 보내면 사본도 남지 않습니다.

여기에 비밀값은 아예 AI에게 가지 않는다는 원칙이 겹칩니다. 커넥터 토큰은 서버 키로 잠가 화면 응답에 싣지 않고, 러너가 그 일의 도구를 붙일 때만 풉니다.

솔직하게 적으면, 11월 21일부터는 모든 일꾼 에이전트가 비공개를 읽습니다. 팀을 없애면서 "권한을 나눠 놓으니 복잡하다, 비공개도 그냥 읽어"로 정했습니다. 그전에는 브라우저 일꾼과 비공개를 읽는 일꾼을 섞지 못하게 막는 규칙이 여럿 있었습니다. 그래서 지금 에이전트를 막는 것은 "비공개를 못 본다"가 아니라 **일 하나에 묶인 토큰, 도구 목록, DB에 닿지 않는 길, 원문과 비밀값의 분리**입니다.

## 이 구조의 대가

- **도구를 하나 더할 때마다 권한을 정해야 합니다.** `scope`를 빼먹을 수 없게 기반 클래스의 추상 칸으로 두었지만, 어느 권한이 맞는지는 사람이 정합니다.
- **AI는 도구가 열어 준 만큼만 압니다.** 자유로운 SQL 질의가 안 되니, 새로운 질문이 생기면 도구부터 만들어야 합니다.
- **같은 권한의 일꾼끼리는 막지 않습니다.** 위에 적은 대로, 지금은 일 하나에 묶는 쪽으로 막고 있습니다.

## 다음 글

다음 글은 **AI와 오래 일하려면 규칙은 문서가 아니라 검사로**입니다. 버전 표의 트리거처럼, 지침 파일에 적어 둔 규칙을 하나씩 테스트와 검사 스크립트로 옮긴 이야기입니다.
