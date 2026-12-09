---
title: "Moida 6. Why I Scrapped an AI Agent Org Chart After Two Weeks: Roles and Delegation Limits Instead of Reporting Lines"
description: "I organized AI agents with team leads, team members, and reporting lines, then tore it out after two weeks. Now one lead delegates to twelve role workers with the same permissions; only delegation limits and loop prevention stayed."
pubDate: 2026-12-06
tags: [moida, ai-agent, architecture]
draft: false
---

In [Part 2](/en/blog/moida-02-runner/) I wrote that the server only lends out work and the runner runs the AI. That leaves a question: **how do you split one job across several AIs?**

The first answer was to draw an org chart, like a company. I grew that organization for two weeks, then tore the whole thing out on November 21. Today one lead hands work to twelve role workers that share the same permissions, and the server caps delegation at depth 3.

![The path the agent structure took](./agent-path.png)

## The first choice: a company-style org chart

This is the design screen from November 6. Under the owner sits a blog team lead, and under that, people in charge of research, drafts, and the browser. It follows the way Paperclip, an open-source project I studied, treats agents as a company org chart.

![The agent organization design screen from November 6](./mock-1106-org.png)

The reason in the decision log at the time:

> Imitating rank with role descriptions alone has no teeth. Code has to block the scope, depth, and limits of delegation so work doesn't spread.

So I built the organization in code.

| What I built | What it does |
|---|---|
| `reports_to` | Each agent's manager. Up to 4 levels |
| `delegate_task` | A lead delegates only to the team directly below. Exceeding a limit returns `rule_violation` |
| `waiting` | After delegating, the lead's job lets go of execution and waits |
| Goal tree | Every job carries the chain of goals above it, so the agent knows why it's doing the work |
| Approvals | Approval requests go only to the owner |

`waiting` was there from the start. If a lead holds on to execution while waiting for its team, then with only one runner they end up waiting on each other and stall.

## Over two weeks, every problem added a rule

Over the next two weeks, a rule was added every time a problem came up.

- **November 14, no mixing permissions.** An agent that reads private data couldn't delegate browser work. If an AI that has read private data opens a web page, it can be tricked by instructions planted on the page into leaking information through a URL or a form input. Browser work was assigned separately by the admin from the browser menu.
- **November 17, the delegation contract.** A lead sees only the one level directly below, and doesn't receive the whole org chart or the policy text. Instead, the server computes worker info (job count, results from the last 7 days, engine, connectors).
- **November 19, wait deadlines.** The single slowest team member (waiting for approval, waiting for a login, or a dead runner retried three times at 2 minutes each) held up the entire answer in the conversation. Waits got deadlines, and I added "answer with what we have so far".
- **November 20, a team that leaves evaluations.** Each completion criterion gets a 1–5 score (`task.verdicts`, append-only), and I built a 30-day scorecard.

Each one had its reason. The problem was what they looked like all together.

## The problem: a complicated structure and broken conversations

On November 21, I said this in a conversation:

> Splitting into teams for no reason makes it complicated · make them agents that all do the same work · just let them read private too

The decision log records two problems.

1. **The structure was complicated.** Reporting lines, team leads, 11 team templates, a weekly team check, an app operations team. Delegating one job meant first working out who was under whom.
2. **Conversations broke off.** An AI that read private data couldn't do browser work, so saying "look it up on the web" mid-conversation ended with "please ask in a new conversation". What I wanted was a single assistant: one AI that browses the web and returns the result right away.

The no-mixing rule was there for security, but because of it the product couldn't be used.

## The change: one lead and workers with equal permissions

![Roles instead of reporting lines](./team-vs-roles.png)

| Removed | Kept |
|---|---|
| `reports_to`, team leads, 11 team templates | Delegation limits |
| Weekly team check, app operations team | Waiting and its deadlines |
| The no-mixing permission rules | Plans and verdict notices |
| Different permissions per agent | Scorecard and learned rules |

- Every worker has the same permissions. They read private data too, and use the browser, code, and make work alike.
- Conversation happens only with the lead (now named Moda). The lead delegates to workers.
- Instead of "the team lead", the reviewer is **"a worker other than the agent that submitted the work"**.

The risk is written into the decision log as is. I was told that if an AI that reads private data opens a malicious page, information can leak through a URL or an input, and I chose this knowing it. In exchange, **actions that change the outside world (publishing, sending, deleting) still require approval**.

## Interface 1: workers are roles, not names

After removing teams, at first people added workers like "Worker 1, Worker 2…". A week later (November 28) that changed too.

> Can't we delete the existing WorkerN and just force them to stay — and then the agents run things on their own under those personalities

Roles are a fixed list the server always keeps (`task/agent-roles.json`). It started at seven and became twelve on December 2.

| Role | Key | Job kinds it takes |
|---|---|---|
| Planning, research, writing, review, retrospective | planner · researcher · writer · reviewer · retro | general |
| Design | designer | make |
| Architecture, development, code review | architect · developer · code-reviewer | code |
| Testing | tester | code · make |
| Browser | browser | browse |
| Memory | memory | tidy_session · general |

The admin can't rename or delete role workers; only their tool, model, and limits can be changed. The lead delegates **by role** instead of by worker id.

```ts
// One subtask in delegate_task (trimmed)
{
  request_id: string,      // the same delegation arriving twice yields only one
  role?: 'researcher',     // one of AgentRoles.KEYS. If set, goes to that role's worker
  to_agent_id?: string,    // when there's no role, pick the assignee directly
  kind: 'general',
  title: string,           // up to 200 chars
  instruction: string,
  after?: string[],        // start after these jobs finish
  engine?: string,         // claude · codex · gemini, chosen by the lead per job
  goal?: { done_when, must_not, tools, fresh_days },
}
```

If both `role` and `to_agent_id` are left empty, the server picks, among the role workers that take that job kind, the one currently holding the fewest jobs. Only the server knows who is free.

## Interface 2: workers delegate too, with smaller limits

The same day, I opened up one more thing.

> So that when those agents need more work done, they can use agents

What only leads could do, every worker can now do. With no reporting lines, the only thing keeping work from spreading endlessly is code.

![What the server blocks when workers delegate to each other](./delegation-limits.png)

```ts
class DelegationPolicy {
  static readonly DEPTH_MAX = 3;          // delegation depth
  static readonly ROUNDS_MAX = 3;         // times one job may delegate or wait more
  static readonly DELEGATE_AT_ONCE = 5;   // how many at once
  static readonly SUBTASKS_MAX = 10;      // all subtasks one job delegates
  static readonly NESTED = { rounds: 2, atOnce: 3, subtasks: 5 } as const;

  // This job's limits: top-level jobs as is, delegated jobs get NESTED
  private static limitsOf(parent) {
    if (parent.depth > 0) return P.NESTED;
    return { rounds: P.ROUNDS_MAX, atOnce: P.DELEGATE_AT_ONCE, subtasks: P.SUBTASKS_MAX };
  }
}
```

A delegated job gets smaller limits than a top-level one. Since they narrow going down, even delegating all the way to depth 3 puts a ceiling on the total number of jobs. A worker can't delegate to itself, the lead, or a deleted worker, and review or verification jobs can't delegate at all.

Two things couldn't be stopped by limits alone. `DelegationChain` watches for those.

- **Loops.** A delegates to B, and B delegates the same work back to A.
- **Passing it along whole.** Handing a received instruction to another worker unchanged. You end up with workers that do nothing but pass the buck.

For this, each delegated job carries a chain (`payload.chain`): the assignees of the jobs above it and the first 400 characters of their instructions. A new delegation is compared against that chain.

```ts
static assertNew(parent, workerId, instruction) {
  const ask = DelegationChain.askOf(instruction); // collapse whitespace, first 400 chars
  if (DelegationChain.next(parent).some((l) => l.agent === workerId && l.ask === ask))
    throw new RuleViolation('That agent already received this job above with the same instruction. Don\'t hand the same work back');
  if (parent.depth > 0 && ask === DelegationChain.askOf(parent.instruction))
    throw new RuleViolation('Don\'t pass on the instruction you received as is. Delegate only the parts to split off');
}
```

A top-level job (delegated by the lead or the admin) may pass its instruction along as is. It's common for the lead to hand what it was told straight to a single worker.

Going over isn't a new error type; it comes back as `rule_violation`. The blocking message says **what to do instead** for the same reason as the hook in [Part 5](/en/blog/moida-05-checks/): so the AI can go straight down the right path from where it was stopped.

## Limits and approvals hold work together instead of rank

Here's what does the org chart's job today.

| What the org chart did | Now |
|---|---|
| Who delegates to whom (reporting lines) | Delegate by role. The server picks a free worker |
| Keep work from spreading (only leads delegate) | Depth 3, NESTED limits, blocking loops and pass-alongs |
| Review (the lead checks) | A worker who didn't submit the work checks |
| Risky work (splitting permissions) | Actions that change the outside world require approval |
| Is it doing well (team check) | Scorecard, help and harm counts on learned rules |

## The cost: permission-based protection and two weeks of work

- **There's no protection from splitting permissions.** A worker that has read private data opens web pages. As I wrote in [Part 4](/en/blog/moida-04-mcp-read/), what binds workers today isn't "they can't see private data" but a token bound to one job, the tool list, and approvals.
- **I threw away two weeks of work.** 11 team templates, the weekly team check, the app operations team. I even had to build a separate check so old terms (team lead, team member) don't linger in prompts.
- **The limit numbers are guesses.** 3, 5, 10 and NESTED's 2, 3, 5 are the values I first picked. I never measured them.

One last thought. Rank in human organizations exists because people hold different permissions and information. For AI workers running the same model with the same permissions, reporting lines only added rules. What was needed wasn't rank but **limits that keep work from spreading**. (This is my opinion.)

## Next post

The next post is **having AI review AI's results**. I'll write about how "a worker other than the agent that submitted it" reviews after team leads were gone, and the verdicts that leave a score for each completion criterion.
