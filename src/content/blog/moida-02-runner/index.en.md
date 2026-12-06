---
title: "Moida 2. Why There's No AI in the Server Itself"
description: "The runner borrows work and runs the AI; the server only lends work out and collects approvals. The interfaces, and the reasons behind them."
pubDate: 2026-12-06
tags: [moida, ai-agent, architecture]
draft: false
---

To organize sessions and draft posts, AI has to do the work. Where to run that AI was Moida's first big decision.

## What I chose and what I didn't

| Option | Upside | Why I didn't choose it |
|---|---|---|
| The server calls an LLM API directly | A few dozen lines of code | Even with a subscription, you pay separately per use. The AI runs with the server's permissions |
| The server launches an AI CLI | You can use the subscription CLI | The CLI, its login, and a shell move into the server. The server has to control Docker |
| **A runner borrows work** | No AI in the server. The runner can run anywhere | You have to build one more program (the runner) and a queue |

I chose the third. The server keeps a pile of work and only lends it out. The runner runs the AI with Claude Code or the Codex CLI. The same runner code runs on my computer and in a container next to the server.

![No AI in the server itself](./runner-map.png)

## Interface 1: the queue is one table

Work created by conversations, schedules, and other modules all goes into `task.tasks` as one row each. When a runner asks for work, the server takes it like this (conditions trimmed from the real query).

```sql
SELECT * FROM task.tasks
WHERE space_id = $1 AND status = 'queued'
  AND (agent_id = ANY($ready_agents) OR kind = ANY($agentless_kinds))
  AND (kind = ANY($sandboxed_kinds)) = $runner_is_sandbox
ORDER BY priority DESC, id
LIMIT $limit
FOR UPDATE SKIP LOCKED
```

- **`SKIP LOCKED`**: even when several runners ask at once, the same row is never taken twice. There's no separate message queue.
- **`lease_until`**: borrowed work carries a 2-minute lease. It's extended every time the runner reports, and if the runner dies, another runner picks the work up after 2 minutes.
- **Work a runner can't do is filtered out in SQL.** A runner that isn't a sandbox doesn't get code work, and a runner without a browser doesn't get browser work. Nothing is borrowed just to be handed back.

## Interface 2: the MCP tools the runner uses

The runner never touches the server's DB. It talks only through the tools at `/mcp`.

| Tool | What it does |
|---|---|
| `next_jobs` | Announces what the runner can do and borrows work. If there's none, waits up to 25 seconds |
| `report_progress` | Reports progress, tokens, and subscription usage. Extends the lease, and the reply says whether the work was cancelled |
| `submit_result` | Hands in the result |
| `release_job` | Hands back work it can't do, with a reason |
| `request_approval` | For actions that reach outside, like publishing, sending, or deleting, it only files an approval request |

The input to `next_jobs` is "what this runner can do" (trimmed).

```ts
class NextJobsInput {
  waitSeconds: number;            // wait up to 25 seconds (long polling)
  limit: number;                  // up to 10 at a time
  tools: string[] | null;         // AI CLIs it can run: ['claude', 'codex']
  ownLogins: string[];            // logins the runner has on its own
  browser: boolean;               // is it attached to the server browser?
  cliVersions: Map<string, string>; // CLI versions to record in the run log
}
```

Because the runner asks first, it needs no inbound port. Even a laptop behind a home router just has to start it.

![The order one job runs in](./job-flow.png)

## A snag in the design: sharing a login breaks it

The server runner handles up to 3 jobs at once. But some CLIs rotate their refresh token on every use. If two jobs refresh with the same credentials at the same time, the slower one presents a token that's already been used, and the login breaks.

So this rule applies when lending work out.

```ts
// Tools whose credentials rotate run one at a time per space
static canStart(tool, ownLogins, busy): boolean {
  return ownLogins.includes(tool)
    || !(Engines.rotating().includes(tool) && busy.includes(tool));
}
```

If the runner has its own login (my computer), nothing is blocked. Only jobs that use a login stored on the server run one at a time. The server makes this call rather than the runner, because only the server knows everything that's running right now.

## The AI doesn't get a shell

What the runner gives the CLI when it launches is fixed.

| Given | Not given |
|---|---|
| Read · Write · Edit, skills | A shell |
| One MCP server: moida | Other MCP servers and settings I've connected |
| A job token for this one job only | The runner's device token |
| Empty temp folders (config and home) | My home folder (even reading is blocked) |

Sessions and web pages the AI reads may contain instructions someone planted. And the runner also runs on my computer. I chose to make sure that even if the AI is fooled, there's nothing within reach.

Code work that truly needs a shell runs only in **one sandbox container**. Even there the AI runs as a non-root user, its changes come back only as a patch, and the runner applies that patch to a clean clone before pushing. Outbound traffic goes only to port 443 and only to hosts on an allow-list. That part deserves its own post.

## The cost of this structure

- **Every CLI is different.** Config files, how MCP is attached, how the shell is blocked, the output format: all different, so there's an adapter per CLI. Right now there are three: Claude, Codex, and Gemini.
- **When a CLI changes, the runner changes.** So that a CLI with renamed settings doesn't silently ignore them, it's launched in strict mode and fails right at startup.
- **Cost was invisible.** A subscription doesn't tell you what one job costs. On December 1 I made each engine able to run on an API key too, and made the cost of each job visible.

## Next post

The next post is **why Postgres, not git, is the source of truth**. I'll cover the interface where triggers lock the version tables, and why I didn't choose md files as the source.
