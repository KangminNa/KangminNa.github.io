---
title: "Moida 7. Why I Didn't Chop AI Sessions Into Vectors: 43% by Score, 84% With a Fast Model"
description: "How I collect Claude Code and Codex sessions on a server and stitch them back in: raw storage, turns, and a fast model that picks, instead of embeddings. Score picking had 0.43 recall, the fast model 0.84."
pubDate: 2026-12-30
tags: [moida, ai-agent, architecture]
draft: true
---

"Wasn't there a session where we built something like Google Docs?" To answer a question like that, I wanted to find an old session and attach it. My first version scored sessions by overlapping words and targets and took the top 20. It found only 43% of the right sessions. A fast model picking for the same questions found 84%.

This post is about how I gather Claude Code and Codex sessions on the server and stitch them back in, and why I chose raw storage, turns, and a fast model that picks instead of vector search. The "AI reviews AI" post that [Part 6](/en/blog/moida-06-team/) promised is postponed. The direction changed in between.

## I Brought Back Session Collection, for a Different Use

Through Part 6 this series was about the AI team on the server. On December 9 I deleted session collection and the wiki. Collecting sessions and growing them into a wiki was something nobody used.

On December 16, under a new direction, I brought it back. The thinking is done by Moda on the server, so old Claude Code and Codex sessions, plus Moda's own sessions, become Moda's context. This time they aren't grown into knowledge. They're only material to pull in. The README now describes the project as "an open-source agent that manages multiple AIs and sessions in one place."

There are four decisions in this post. I keep the raw data as is, I don't build summary cards, I cut conversations into turns, and I hand the picking to a fast model.

## Keep the Raw Data, Rebuild the Cleaned Version

Sessions are stored in three layers.

| Layer | Contents | Notes |
|---|---|---|
| Raw | The bytes exactly as received | gzip, then encrypted with a server key, append-only, the AI can't read it |
| Cleaned lines | Messages, one line per tool call, compact summaries, signal lines | Can be rebuilt from the raw data with `parse_rev` |
| Rule card | First and last human message, start of the last compact summary, changed files, where to resume | Extracted when a session is read without a table |

The reason for keeping the raw data fits in one sentence: the parser can't know today everything that will matter. This came up in a conversation.

> How do we know what's essential? What if those fields are exactly where the hooks fix things?

Like the hook fix points from [Part 5](/en/blog/moida-05-checks/) (blocks and denials), some fields may only become important later. Once the parser drops a field, you can't get it back. With the raw data, I raise `parse_rev` and rebuild the cleaned version.

### Eight Signal Lines, Extracted by Rules With No AI

The cleaned version has signal lines: `tool_error`, `denied`, `hook_block`, `hook_note`, `interrupted`, `compact`, `files_changed`, and `api_error`. All eight are extracted by rules, with no AI.

The first survey covered 41 Claude Code files (523MB, 129,000 lines) and took 5 seconds.

| Line | Count |
|---|---|
| Tool lines | 17,510 |
| assistant | 4,152 |
| user | 744 |
| `files_changed` | 332 |
| `compact` | 190 |
| `tool_error` | 134 |
| `hook_note` | 112 |
| `hook_block` | 112 |
| `denied` | 27 |
| `interrupted` | 3 |
| `api_error` | 1 |

The three open-source projects I looked at (claude-mem, codeg, ccusage) don't extract denials, hook blocks, or interruptions by rule. Moida extracts them separately.

## I Didn't Build AI Summary Cards

My first design (S1d) was "after 30 quiet minutes, an AI stacks up a 1,500-character card." As I worked on it, I realized I had no basis for 1,500 characters.

- Large sessions are compacted by the CLI itself when the context fills up, and it leaves a summary (Claude `isCompactSummary`, Codex `compacted`).
- A session with no compact still fits in context if you read it from the start.
- Of five open-source projects (claude-mem, codeg, ccusage, claude-code-log, agent-sessions), only claude-mem makes AI summaries, and it builds them ahead of time on every turn.

So I use AI-free rule cards, and when reading I start from the last compact summary.

```ts
session_read({ from: "resume" })  // read from the last compact summary
```

One card is about 800 characters, and 10 cards come to 3,000 to 4,000 tokens.

## Turns Break at Human Messages, Not at Idle Time

When I first split a session into segments, I cut at idle gaps (the C0 survey). The criterion kept shifting.

| Idle gap | Segments |
|---|---|
| 5 min | 704 |
| 15 min | 466 |
| 30 min | 418 |
| 60 min | 384 |

So in C1 I changed it. A turn runs from one human message to just before the next. For each turn I record what was read, written, and run, by target (file, command, site, repo, pr, app).

Verdicts aren't stored in the table. They're computed at read time.

- If the next human message is an approval, the turn is resolved.
- If it asks for a fix, the turn is unresolved.
- If the targets overlap (Jaccard ≥ 0.2), it's a continuation.

That way I can change the rule later without rebuilding stored data.

## Score Alone Found 43% of the Sessions

In C2, picking is done by score, with no AI.

```text
score = target match 5 (3 if loose) × kind weight × IDF (command weight 0.3)
      + Σ log(1 + word count)
      + recency 2·½^(days/14)
      + same cwd 2
      + resolved turn 1
```

It takes the top 20 and looks at 3 turns per session. It's fast and explainable, but it only sees overlapping words and targets. Whether "something like Google Docs" means "writing documents together," or whether the answer to "do we still use it?" is a deleted session, only shows up if you read the meaning.

## A Fast Model Picks, and Code Owns the Route

The principle in C5a fits in one line: the fast model does the picking, and code owns the route.

1. I give the model session cards (the latest 150, one line per session).
2. The model picks up to 5 sessions.
3. I give it turn cards for those sessions.
4. The model picks up to 10 turns.

Code sets the order, the counts, the character budget, the deadline, and the number of calls (up to 3). If the model answers with a number that isn't on a card, it's discarded. "No session to look at" is a valid answer. If it's late or fails, picking falls back to score (Moda's conversations).

Here's how I measured. I took one long real session, cut it into 49 pieces, and treated each piece as a session. I wrote the correct answers by hand. I tuned the setup on 25 other questions, then measured on 22.

| 22 questions | Session recall | Session precision | Right turns | Got "none" right |
|---|---|---|---|---|
| Score, top 20 | 0.43 | 0.10 | 0.27 | 0/5 |
| Fast model (three runs) | 0.84~0.86 | 0.84~0.88 | 0.82~0.86 | 5/5 |
| With same-file links added | 0.77 | 0.84 | 0.73 | 5/5 |

The median took 7 to 8 seconds, and nine in ten finished within 10 to 12 seconds. The cost was under $0.01 per question (computed at API prices).

The last row surprised me. Writing in the sessions that edited the same file as continuations made the results worse.

## What I Need Isn't Similar Text, It's What Was Decided Then

I wrote the reason for skipping vectors in the README.

> What's needed isn't similar text, it's "what did we decide then, and what did we change?"

Since it finds related sessions and attaches them, broadly speaking this is also RAG. It doesn't train the model. I haven't given up on embeddings, only postponed them. I plan to add them on top of segment summaries only if the miss rate turns out to be high.

## The Cost: Numbers From One Person's Sessions

- **There's one source of data.** It comes from one person's single session, and I wrote the answers by hand. The numbers above hold under those conditions. The real score will come from the plan score (the share that actually gets read).
- **I chose to attach nothing over attaching the wrong thing.** When attaching to a person's first question in Claude Code or Codex (F1), if picking fails I don't fall back to score. I attach nothing, because a precision of 0.10 would attach wrong sessions.
- **There are more model calls.** Each question costs a few seconds and under $0.01.
- **The raw data stays.** In exchange for being able to rebuild the cleaned version, the raw data is append-only and never deleted.

## Next Post

The next post is about **the "deleted" decision the session cards missed**. The session cards held only human messages, so they missed it. I'll write about how I made each finished session extract up to eight lines of conclusions and show them next to the original text. (December 30)
