---
title: "Moida 1. I Set Out to Build a Dev Blog and Ended Up Building an AI Agent Runtime"
description: "Two months in which a dev blog project, meant to hand writing and work off to AI like Claude, turned into Moida, an AI agent runtime. A record of how the mockups and the design changed."
pubDate: 2026-12-06
tags: [moida, claude, ai-agent]
draft: false
---

If you're a developer, I think you've wondered at least once what to do about a dev blog. I always have.

These days most of my development happens inside conversations with Claude Code or Codex. But those sessions are scattered across computers, and once I close one I never open it again. **Collect the sessions I worked through with AI, and use them as material for blog posts.** That's the project I started: **Moida**.

And today, Moida is not a blog project. This first post covers the five forks in the road between then and now, and what I chose and dropped at each one.

![The path Moida has taken](./timeline.png)

## 1. Where to store the sessions?

The first mockup's working name was Loam. At the first commit on October 5 it became **Cairn**, the pile of stones hikers stack along a trail. One session, one stone.

![September 27 mockup: Loam](./mock-0927-loam.png)

**The question:** blog posts are md files, so why not keep sessions as md in a git repository too?

**The answer I chose:** Postgres is the source of truth; git is only for backup.

| Option | Verdict |
|---|---|
| md + git as source | Every write needs a commit and a push, sessions arriving at the same time conflict, and filtering out private ones is hard |
| **Postgres as source** | md is produced as an export |

The interface is two MCP tools. The AI tool turns a session into a note, gets it checked with `check_session`, and after a person confirms it, uploads it with `save_session`. The version tables for sessions and posts have triggers that block UPDATE and DELETE. "Never throw away what came in" is enforced by the database, not by code review.

The screens started out as a 3D pile of stones, following the name. It was too heavy to look at for long, so I cut it down to a graph of dots and lines.

![October 8 mockup: a 3D screen stacking sessions as stones](./mock-1008-night.png)

![October 14 mockup: the blog front page](./mock-1014-blog.png)

![October 31 mockup: graph of posts, wiki, and sessions](./mock-1031-graph.png)

## 2. Who does the organizing?

**The question:** organizing sessions and drafting posts has to be done by AI. Should that AI run inside the server?

**The answer I chose:** no AI in the server itself. A **runner** borrows work from the server, runs it with subscription CLIs (Claude Code, Codex), and hands back only the result. Publishing, sending, and deleting can't be done by the AI directly; it can only file an **approval request**.

I dropped the option of calling an LLM API straight from the server. It costs money on top of the subscription, and the AI would run with the server's permissions. The queue SQL and the shape of the MCP tools are in the next post.

On November 1, stages 1 to 6 (tasks, approvals, runners, blog automation, wiki graph) were merged on top of this structure. That day had 77 commits.

## 3. What to hand off, and who to talk to?

Once there was a runner, there was no reason to have it write only blog posts. A server-side browser, sandboxed code work, document outputs, and schedules followed. On November 14 I rewrote the direction.

> Work that's handed off is done by the server's AI; people state the goal and only approve.

**The question:** should a person deal with several agents directly, or talk to just one?

**The answer I chose:** a person talks to one **lead**. The lead splits up the work and gathers the results as cards. The person approves only what they pick from the cards.

![November 14 mockup: a conversation with the lead](./mock-1114-chat.png)

The "team lead / team member" roles in that mockup were removed a week later. Today there is one lead and a set of workers that are identical except for their roles. Why I removed them deserves its own post.

## 4. Should the blog grow into apps?

**The question:** I wanted a dev blog, a travel blog, and a magazine as separate things. Add features to one blog, or make the blog one of several apps?

**The answer I chose (November 18):** the blog is one of the apps. Each app has its own screen code and domain, while Moida provides members, data, and server code (app functions). On November 26 I also renamed Cairn to **Moida** (Korean for "to gather").

![November 26 mockup: the Moida intro screen](./mock-1126-moida.png)

This was the period with the most commits: 93 on November 28 alone.

## 5. And then I deleted it

On December 5, I deleted the apps, community, and app functions I'd spent more than two weeks building, all at once. What I said at the time was one line.

> Let's drop hosting from Moida.

**The question:** is hosting other people's apps Moida's job?

**The answer I chose:** no. Moida goes as far as gathering, handing off, and getting approval.

Today Moida is building **search and newsletters** (gathering what people ask into cards, then into documents and subscription mail) and a **workshop** (a place to invite people and make writing and designs together with agents). The dev blog I originally meant to build is this blog. It lives outside Moida.

## What didn't change

What I was building changed three times, but the principles stayed the same.

1. Postgres is the source of truth.
2. Never throw away what came in.
3. What people decide comes first. AI doesn't overwrite it; it leaves a proposal.
4. Private by default.
5. No AI in the server itself.
6. Publishing, sending, and deleting run only after approval.
7. Passwords and payment details never go through AI.

The rest kept running when I deleted the apps wholesale thanks to module boundaries. One module is one Postgres schema, and there are no foreign keys between modules.

## With Claude

Of 978 commits, 900 are recorded as co-written with Claude. The order was always the same. Claude shows the interface first (tables, API shape, error cases, the alternatives not chosen), and code gets written only after I approve. Whatever we decide goes into the decision log.

![Commits per day](./commits.png)

There were problems too. The guideline file Claude reads every time grew to 29KB, and features that have been deleted are still in it as "done". I'll write about that separately as well.

## Next post

The next post is **why there's no AI in the server itself**. I'll write it around the interfaces: the queue SQL the runner uses to borrow work, the shape of the MCP tools, and why the AI doesn't get a shell.
