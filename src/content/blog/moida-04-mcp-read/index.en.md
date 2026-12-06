---
title: "Moida 4. How AI Reads the DB: /mcp and Five Layers of Read Restrictions"
description: "AI reads only through tools at /mcp, never SQL. How a token becomes a requester, only visible tools are listed, and the Query filters in SQL, plus the limits on what agents can read."
pubDate: 2026-12-06
tags: [moida, mcp, security, ai-agent]
draft: false
---

In [the last post](/en/blog/moida-03-postgres/) I wrote about putting the source of truth in a single Postgres. That leaves one question: **can any AI attached to that server read anything?**

Obsidian LiveSync hides the content from the server with end-to-end encryption. If the server knows nothing, nothing can leak from it. Moida couldn't do that, because the server has to decide visibility and which fields a person edited. So it went the other way: **the server sees the content and hands each reader only what's been filtered for them.**

## What it means to read through /mcp

In Moida, AI can't send SQL to the DB. My Claude Code and the runner's agents both connect over MCP (Model Context Protocol) to a single address on the server, `/mcp`, and the only thing they can do is call the **tools** the server opens to them. A tool is a function with a fixed name and input shape, like "read one session (`get_session`)" or "search sessions (`search_sessions`)".

This is the order an AI goes through to read one session.

![What it means to read through /mcp](./mcp-read.png)

**1–2. The token becomes a requester.** On every request, the token in the `Authorization` header is opened and turned into a requester (Actor). There are two kinds of token.

![Two kinds of token come into /mcp](./tokens.png)

| Token | Who | Permissions |
|---|---|---|
| Device token | My Claude Code or Codex connected with `moida connect`, and runners | The permissions granted when connecting (`read_public`, `read_all`, `upload`, …) |
| Job token | An agent launched by the runner | That one job. On every call the server checks the job is still alive |

Anything else gets a 401. Calling the REST API (`/api/...`) with the same token gets you treated as a visitor who isn't logged in. The only path AI has is `/mcp`.

**3. Only visible tools are listed.** An MCP client first asks "what tools are there?" with `tools/list`. The server lists only the tools that requester can use (`McpEndpoint`, trimmed).

```ts
const visible = tools.filter((t) => actor.mayUseTool(t.name) && t.allows(actor));
server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: visible.map(...) }));
```

`mayUseTool` is the "tools this job may use" list sealed into the job token, and `allows` is the permission each tool declares. `get_session` is declared like this.

```ts
class GetSessionTool extends BaseTool {
  readonly name = 'get_session';
  readonly scope = Actor.READ_PUBLIC;   // opens with public-read permission
  override readonly orScope = Actor.READ_ALL; // or with read-all permission
  readonly readOnly = true;
  readonly inputSchema = { properties: { session_id: { type: 'string', format: 'uuid' } } };
}
```

The AI doesn't even know that tools missing from its list exist.

**4. It's checked again on call.** When `tools/call` arrives, the list isn't trusted; the tool and permissions are checked again. Then it passes the agent hook's gate, for when an admin has set "block this tool for this input / require approval".

```ts
if (!tool || !actor.mayUseTool(tool.name)) throw new Forbidden('tool', `no ${name} tool`);
if (!tool.allows(actor)) throw new Forbidden(tool.scope);
if (this.gate) await this.gate(actor, tool.name, args);
const answer = await tool.handle(actor, args, site);
```

**5–6. The tool hands the requester to a Query, and the Query filters in SQL.** Tools don't write SQL themselves; they call `SessionQuery`. A Query is built so it can't be called without an Actor. The WHERE clause in `find` below is the last gate.

The result goes back as JSON text. What the AI receives isn't a table row but the response shape (View) the Query builds, so even when columns are added to a table, no new column leaks to the AI.

## Keeping agents from reading whatever they like: five layers

Having seen the order of a read, here are the safeguards placed along the way, five layers in all.

![Keeping agents from reading whatever they like: five layers](./five-layers.png)

**1. AI doesn't touch the DB.** As shown above, it reads only through `/mcp` tools, and on REST it's a visitor.

**2. Every read takes a requester (Actor).** A Query can't be called without an Actor, and private data is filtered inside the query.

```ts
// One session row this requester may see (excluding trash, other spaces, and private)
private async find(actor: Actor, id: string): Promise<SessionRow> {
  const [row] = await this.sql`
    SELECT s.* FROM vault.sessions s JOIN vault.nodes n ON n.id = s.node_id
    WHERE s.node_id = ${id} AND s.space_id = ${actor.spaceId} AND n.deleted_at IS NULL
      ${actor.mayRead(id) ? this.sql`` : this.visibleTo(actor, 's.visibility')}`;
  if (!row) throw new NotFound('session not found');
  return row;
}
```

A session you can't see gets **exactly the same answer as one that doesn't exist**. Answering "no permission" would leak the fact that the id exists. Search, too, counts and ranks **after** filtering by visibility. Counting first would reveal private items through something like "3 of 12 results shown".

**3. Permissions differ per token.** The AI tools on my computer read only as far as the permissions on their device token (`read_public`, `read_all`, `upload`, …).

**4. Agents come in with a one-job token.** The runner's agent never gets the runner's device token; when work is borrowed, it gets a job token bound to that one job.

```ts
class AgentActor extends Actor {
  constructor(
    spaceId: string,
    agentId: string,
    readonly taskId: string,              // this one job
    private readonly scopes: ReadonlySet<string>,  // permissions set for that agent
    private readonly reads: ReadonlySet<string>,   // ids allowed for this job only (material a person picked)
    private readonly tools: ReadonlySet<string> | null, // tools this job may use
  ) { ... }
}
```

The token is sealed with the server key so it can't be forged, it isn't stored, and on every call the server checks the job is still alive. When the job ends, so does the token. Ids allowed through `reads` don't show up in lists, search, or the graph; they open **only when read by that id**. The agent reads only what a person handed it with "use this session for reference", and can't rummage through what's next to it.

**5. Transcripts go only to the runner holding that job.** A session transcript (the whole conversation) is given via `read_transcript` only to the runner that borrowed the job of writing that session's note. It isn't copied into other tables or events, so when it's moved to the trash, no copy is left behind.

On top of this sits the principle that secrets never go through AI. Connector tokens are locked with the server key and never included in screen responses; they're unlocked only when the runner attaches that job's tools.

To be honest: since November 21, every worker agent can read private data. When I removed teams, I decided "splitting permissions makes things complicated; just let them read private too." Before that there were several rules preventing a browser worker from being mixed with a worker that reads private data. So what restrains agents today isn't "they can't see private data" but **a token bound to one job, the tool list, no path to the DB, and keeping transcripts and secrets separate**.

## The cost of this structure

- **Every new tool needs a permission decided.** `scope` is an abstract field on the base class so it can't be forgotten, but a person still decides which permission is right.
- **AI knows only as much as the tools open up.** There's no free-form SQL, so whenever a new question comes up, a tool has to be built first.
- **Workers with the same permissions aren't restricted from each other.** As written above, the restriction today is binding each one to a single job.

## Next post

The next post is **to work with AI for the long haul, turn rules into checks, not documents**. Like the trigger on the version tables, it's the story of moving rules written in guideline files, one by one, into tests and check scripts.
