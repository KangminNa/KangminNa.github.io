---
title: "Moida 7. Running an AI Agent Team with Claude Code and MCP: Failures and a Checklist on the Way to 12 Role Agents"
description: "Field notes from taking an agent team from an org chart to 12 role agents with Claude Code and MCP: a scrapped org chart, one slow worker stalling a chat, delegation limits, blocking loops, and a 7-point checklist"
pubDate: 2026-12-10
tags: [moida, claude-code, mcp, ai-agent]
draft: false
---

An agent team works fine for the first few days. The trouble comes after that. What I actually hit was one slow worker holding up a whole conversation; the hand-it-back loop I never hit, I built checks to prevent it.

These are field notes from running twelve role agents with Claude Code and MCP in Moida, collecting what actually broke. By the end you'll have a checklist of seven things to decide before you build an agent team. The implementation and the reasoning are in [Part 6](/en/blog/moida-06-team/). Here I only cover what broke and what stopped it, in the order I hit it.

## First, a caveat: I didn't measure tokens or cost

The number people want most in a post about agent teams is cost. It isn't here. None of my earlier posts record team-wide token counts or cost, and I won't invent numbers. The same goes for the delegation limits. As I wrote in Part 6, they're the values I first picked, and I never measured them.

Everything below comes from things that really happened and the decision records from those days.

## Setup: one lead hands work to twelve roles

Here's the current structure in one picture.

```
admin ─ chat ─ lead (Moda)
                 │  delegate_task (delegate by role key)
   ┌──────┬──────┼──────┬──────┐
 planner researcher writer developer reviewer ... (12, same permissions)
                 │  a delegated job can delegate more (depth up to 3, smaller limits)
```

- The twelve roles are planner, researcher, writer, designer, architect, developer, tester, browser, reviewer, code reviewer, retro, and memory. The server always keeps this fixed list.
- You talk to one lead. The lead delegates by role key instead of worker id. If you leave the key empty, the server picks the worker that holds the fewest jobs among those that handle that kind of job.
- AI tools like Claude Code connect to one `/mcp` address on the server and can only call the tools the server opens for them ([Part 4](/en/blog/moida-04-mcp-read/)).

It wasn't always like this.

## Failure 1. I built an org chart and only got more rules

On November 6 I organized the agents like a company. Team leads sat above the research, drafting, and browser workers, and reporting lines (`reports_to`) went up to four levels. The reason was that "faking rank with role text alone has no teeth."

Over the next two weeks, a rule got added each time something went wrong.

| Date | Rule added | Why |
|---|---|---|
| Nov 14 | No mixing permissions | An AI that read private data could be fooled by instructions planted in a web page |
| Nov 17 | Delegation contract | A lead sees only one level down |
| Nov 19 | Wait deadline | One slow member held the whole conversation |
| Nov 20 | A team that leaves evaluations | Leave a 1-to-5 verdict for each completion criterion |

Each rule had a reason, but together, handing out one job meant first working out who reports to whom. On November 21 I tore it all out: 11 team templates, the weekly team check, and the app operations team. For workers running the same model with the same permissions, reporting lines weren't needed. What I needed was a limit that keeps work from spreading. (This is my opinion.)

## Failure 2. The slowest worker held the whole conversation

This hurt the most in a delegate-and-wait design. While one member waited for an approval, waited for a login, or retried three times at two minutes each because a runner died, the whole reply stood still.

I fixed it two ways.

- Waiting has a deadline. When it passes, the lead wakes up again.
- The admin can press "answer with what's done so far," and the lead wraps up with only the finished results.

`waiting` (the lead lets go of its run and waits after delegating) was there from the start. With a single runner, a delegating side that holds its run would wait on its workers forever. The deadline came later, on top of it.

## Failure 3. Unlimited delegation spreads

After I removed reporting lines, on November 28 when I switched to roles, I also let workers delegate. After that, only code keeps work from spreading. These are the limits.

| Limit | Top-level job | Delegated job |
|---|---|---|
| Delegations or extra waits | 3 | 2 |
| Delegated at once | 5 | 3 |
| Subjobs in total | 10 | 5 |

Depth goes up to 3. Limits shrink as you go down, so even full delegation to the bottom puts a ceiling on the total number of jobs. I picked the numbers by feel and never measured them. So I can't say how often jobs actually hit a limit.

Limits alone couldn't stop two things.

- **Loops.** A delegates to B, and B delegates the same job back to A.
- **Pass-alongs.** A worker hands the instruction it received straight to another worker and just defers the work.

Each delegated job carries a chain: the assignees of the jobs above it and the first 400 characters of their instructions. A new delegation is compared against that chain and comes back as `rule_violation`. A top-level job may pass its instruction along as is, since that's a common thing for the lead to do.

## Failure 4. Blocking alone stalls the AI, so say what to do instead

I wrote **what to do instead** into every blocking message, like "Don't pass the instruction along as is. Delegate only the part you're splitting off." It's the same reason the hook in [Part 5](/en/blog/moida-05-checks/) says "create a new migration with `pnpm db:new`." It sends the AI down the right path from the spot where it was stopped.

## Failure 5. The AI believes the old words left in a prompt

Even after I removed the teams, "team member" and "team lead" stayed in runner skills and prompts. An AI believes the words in its prompt as written, so it can try to report to a lead that no longer exists. I made the check fail whenever an old term shows up (the skill check in [Part 5](/en/blog/moida-05-checks/)). If you change the structure, guard the words in your prompts with a check too.

## The agent that submitted the work doesn't review it

Once the team leads were gone, the reviewer rule changed too. Now **a worker other than the agent that submitted the job** reviews it. Each completion criterion gets a 1-to-5 verdict, verdicts are append-only, and a 30-day scorecard builds up.

I don't cover how the review loop runs or how many fixes it actually produced in this post. Part 6 only described the structure, and the details are planned for the next post.

## What's left: a 7-point checklist for an agent team

This one is in build order, not the order I hit them.

1. Decide the **role list** before reporting lines. With the same model and the same permissions, rank wasn't needed.
2. Delegate by **role key**, and let the server pick who's free.
3. Put a **wait deadline** on the delegating side from day one. One slow worker holds everything.
4. Set **depth and count limits** that shrink as you go down. The numbers can be guesses at first, but write down that they're guesses.
5. Block **loops and pass-alongs** in code, and put what to do instead in the blocking message.
6. Have **a worker other than the submitter** review, and keep verdicts as an append-only record.
7. When you change the structure, find the **old words in your prompts** with a check.

## The cost of this approach

- There's no protection from splitting permissions. Since November 21 every worker reads private data and opens web pages. What holds them back is a token bound to one job, the tool list, and approval for actions that change the outside world (publish, send, delete).
- I threw away two weeks of work on the org chart.
- I didn't measure cost or the limit numbers. Measuring tokens per job before growing the team is the next homework.

## Next post

The next post is **having AI review AI's results**. I'll write about how a worker other than the agent that submitted the work reviews it, and the verdicts that leave a score for each completion criterion.
