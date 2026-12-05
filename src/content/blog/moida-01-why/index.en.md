---
title: "Moida 1. I Set Out to Build a Dev Blog and Ended Up Building an AI Agent Runtime"
description: "Two months in which a dev blog project, meant to hand writing and work off to AI like Claude, turned into Moida, an AI agent runtime. A record of how the mockups and the design changed."
pubDate: 2026-12-06
tags: [moida, claude, ai-agent]
draft: false
---

If you're a developer, I think you've wondered at least once what to do about a dev blog.
If not... well, I always have. A dev blog: how do I keep one going?

These days most of my development happens inside conversations with Claude Code or Codex. How I solved a problem, the traces of thinking through a design, the trial and error where I was wrong several times: it's all left in those sessions. But the sessions are scattered across computers, and once I close one I never open it again. Whenever I tried to turn one into a post, I had to sort everything out from scratch.

So I thought: what if I gathered all my sessions with AI in one place and used them as material for blog posts?

The project that started that way is **Moida**.

But Moida today is not a blog project. This series is a record of two months in which I set out to build a blog and ended up building something else. This first post is the whole arc.

![The path Moida has taken](./timeline.png)

## The first picture: Cairn

Before writing any code, at the end of September, the first mockup I drew with Claude was called **Loam**. The screen even says "working title." Even then the picture was the same: sessions pile up into a graph, and you pull the topics you like out into posts.

![September 27 mockup: Loam](./mock-0927-loam.png)

At the first commit on October 5, 2026, the name was **Cairn**. A cairn is the stack of stones people build on mountain trails, each adding one. I picked it to mean that each session is a stone, and the stacked cairn guides the next piece of work.

The first README described what Cairn does in four lines.

| | |
|---|---|
| Gather | Upload AI sessions from several computers to my server with a single skill call |
| Grow | My AI tools organize sessions by topic, link them, and grow them into a graph |
| Reuse | AI tools on other computers find past sessions over MCP and refer to them while working |
| Publish | Write easy-to-read blog posts from sessions, photos, and reference material |

For sessions, you call a single skill (`cairn-save`) in Claude Code, the AI turns the session into a note, and uploads it to my server over MCP. The server stores it in Postgres, and the blog writes posts on top of that.

Many of the mockups from this period put the name straight onto the screen. On October 8 I tried a 3D screen that stacks each session as a stone and each topic as a cairn, and on October 14 I drew that pile of stones as the blog's front page.

![October 8 mockup: a 3D screen stacking sessions as stones](./mock-1008-night.png)

![October 14 mockup: the blog front page, "a pile of stones"](./mock-1014-blog.png)

The 3D cairns were fun to look at but heavy to use for long. At the end of October I settled on a calm graph that shows posts, wiki pages, and sessions as just dots and lines.

![October 31 mockup: graph of posts, wiki, and sessions](./mock-1031-graph.png)

A few things I decided then are still the same today.

- **Postgres is the source of truth.** I considered making md files or git the source, but every write needed a commit and a push, which was slow. Git is used only for backups.
- **Information that comes in is never thrown away.** Sessions and posts only stack up new versions each time they're edited, and DB triggers block editing or deleting them.
- **Private by default.** Sessions mix in work for my company and secret values. Sensitive information is removed before upload, and the server decides what gets published.

## To write posts, someone had to do the work

Gathering sessions was quick. The problem was "organize them and write posts." Who organizes them? The AI has to. Then where does the AI run?

Calling an LLM API directly inside the server looked easiest, but I decided not to. Instead I added a separate program called the **runner**. The runner borrows jobs from the server, runs Claude Code or Codex CLI logged in with my subscription to do the work, and just returns the result. There's no AI in the server itself.

I split it this way for three reasons. Even when my computer is off, a runner on the server side does the work; even if the AI misbehaves, the blog and data are fine; and the server install gets lighter. On top of that, the AI can't publish or delete posts directly. Those only run after a human **approves** them.

On November 1, stages 1 through 6 were merged on this structure: jobs and approvals, local and server runners, blog automation that goes from session to draft to publication, and organizing sessions into a wiki shown as a graph. That day alone had 77 commits.

![Commits per day](./commits.png)

## But once I could make AI do work

Once there was a runner, there was no reason to stop at blog posts. I had it work on sites with a browser on the server, fix code in a sandbox and open PRs, produce things like slide decks and documents, and start work on its own at set times.

On November 14 I rewrote the direction entirely. The name was "Sub Me."

> My sessions and my work on the web gather in one place, an AI team on the server does the work I hand off, and the human only states the goal and approves.

From then on the center of Moida wasn't the blog but **a console where you hand off work through conversation and approve the results**. You talk to one lead agent, and the lead divides the work among other agents and brings the results back.

![November 14 mockup: a conversation with the lead. It divides up work, and you pick and approve results](./mock-1114-chat.png)

The "team lead · team members" and "sign-off" in the mockup are words that no longer exist. I removed the team a week later and changed the wording on screen to "approve." I'll write about that separately too.

## The blog became one of the apps

On November 18 I turned the single blog into **multiple apps inside a store**. There could be several apps, like a dev blog, a travel blog, a magazine, and each app has its own screen code. After that, each app got its own domain, members and community, app data, and even server code for the app (app functions). This was the period with the most commits. November 28 alone had 93.

I changed the name then too. On November 26, from Cairn to **Moida**. It means scattered things come together. Sessions, work, people: I felt it was heading toward gathering.

![November 26 mockup: the Moida intro screen](./mock-1126-moida.png)

In the intro screen I made with the new name, the blog appears as one of "our apps."

## And then I deleted it

On December 5 I deleted the apps, community, and app functions I'd spent over two weeks building, all of it. What I said at the time was one line.

> Let's drop hosting from Moida.

Hosting other people's apps for them wasn't what Moida set out to do. Why I made that call, and what held up while I was deleting it, I'll cover in a separate post.

## Moida today

Right now Moida is building two things.

- **Search and newsletters.** When someone asks something, it gathers material into cards to answer, and when the same questions pile up they become documents and subscription emails. The AI proposes search rules, and the server filters them by the numbers before accepting them.
- **Workspaces.** You invite people into a piece of work, and those people and agents write and design together. For the design editor I plugged in the open-source Penpot. Agents remember the decisions and the rejected options for each piece of work, so they don't ask everything again from the start on the next task.

The blog? The dev blog I originally wanted to write is this blog, right here. It lives outside Moida.

## What didn't change in two months

What I was building changed about three times, but the principles written at the top of the repository are almost the same.

1. Postgres is the source of truth.
2. Information that comes in is never thrown away.
3. What a human decided comes first. AI doesn't overwrite what a human fixed; it leaves a suggestion.
4. Private by default.
5. There's no AI in the server itself.
6. Risky actions (publishing, sending, deleting) run only after approval.
7. Passwords and payment methods never go through the AI.

It was this skeleton that kept everything else running fine even after I deleted the apps and community wholesale. Most of this series will probably be about what shape these principles took in actual code.

## With Claude

I built almost all of this project with Claude. Of 978 commits, 900 are recorded as co-written with Claude.

That doesn't mean I said "build it" and waited. Before building a feature, Claude first shows me the interface (tables, API shape, error cases, alternatives it didn't pick), and it writes code only after I approve. What we decide goes into a decision log along with the reasons. That log is now over 200 lines. I'm writing most of this series by rereading it.

Some things went well, and some became problems. For example, the instructions file Claude reads at the start every time grew to 29KB, and it still contains sentences saying features I already deleted are "done." I'll write about that separately too.

## What this series will cover

Roughly in this order, I think.

- Why there's no AI in the server itself: the runner architecture
- Why Postgres, not git, is the source of truth
- To work with AI for the long haul, rules should be checks, not documents
- Building an AI team and then removing it
- Having AI verify AI
- Where to draw the line for approval
- Passwords never go through the AI: designing the server browser
- Why I built an app platform and then tore it all out
- What I learned working with Claude for two months

## Next post

The next post is **why there's no AI in the server itself**. I'll write about how the runner borrows work from the server, why I didn't give the AI a shell, and why I decided to use subscription CLIs as they are.
