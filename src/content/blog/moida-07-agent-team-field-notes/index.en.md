---
title: "Moida 7. Agent Field Notes from Our PR History: Why an Out-of-Scope Check Failure Repeated in Every PR, and a Checklist"
description: "I reread the PRs my agents opened. A check:writing failure from files outside their scope ended with code 1 in PR after PR. Here's what happened and a 5-point checklist."
pubDate: 2026-12-10
tags: [moida, claude-code, mcp, ai-agent]
draft: false
---

On December 6, an agent opened a PR that built the project map. The first line of its summary read: "`npm run check:writing` still fails. The cause is outside the files I'm allowed to change, so I didn't fix it."

These are notes from rereading the PRs that piled up in this repository over the next few days. The same check failure came back in PR after PR. The agent reported it honestly every time, and the failure stayed until a person assigned it separately. By the end you'll have five things to decide before you give an agent a scope. How I built the agent team is in [post 6](/en/blog/moida-06-team/).

## The same em dash error showed up three times, and the outcome split in two

The cause was a single place. The published Korean post `moida-05-checks/index.md` had a long dash character in the headings on lines 33 and 65, and this blog's check treats a dash like that in the body as an error. So the full `npm run check:writing`, which runs with no arguments, exited with code 1 and two errors.

| PR | Commit | Date | Files the agent could change | Result |
|---|---|---|---|---|
| [#2](https://github.com/KangminNa/KangminNa.github.io/pull/2) project map | `5cb24f2` | Dec 6 | `AGENTS.md` only | Reported, not fixed. Check exit code 1, 9 warnings |
| [#3](https://github.com/KangminNa/KangminNa.github.io/pull/3) weekly news post | `ee85a13` | Dec 6 | `src/content/blog` | Replaced the two em dashes with commas. 0 errors, 9 warnings, build of 108 pages passed |
| [#5](https://github.com/KangminNa/KangminNa.github.io/pull/5) agent-building-loop post | `7e9086e` | Dec 7 | the `agent-building-loop` folder | Reported, not fixed. Full check exit code 1 |

Same failure, but the scope differed by one step, so the results split. The agents' judgment wasn't different. In #3 the file that caused the error was inside the scope. In #2 and #5 it wasn't.

## Reporting an out-of-scope failure with a fix was the right call

The agent in #2 wrote down the two failing lines and the fix (swap in a comma or a colon) and left the file alone. The only file it was allowed to change that time was `AGENTS.md`.

I think not fixing it was correct. In #3 the scope was wide enough to fix it, and even that summary added a note: the headings of a published post changed, so revert it if you don't want that. Editing a file outside the task's scope is something a person should look at once more.

## The report repeated, and the failure stayed

The trouble comes next. In #5 the agent split its result in two. `npm run check:writing -- agent-building-loop` gave 0 errors and 1 warning, and the full-check failure came from `moida-05-checks`. That split was useful.

But the same sentence came back every time the PR changed.

```
#2  5cb24f2   "outside what I can change, so I didn't fix it"
#5  7e9086e   "the full check keeps failing with code 1; a separate task is needed"
    7f18bb0   "caused by two em dashes in moida-05-checks, already on main"
    e3ffec8   "the full check still exits with code 1 and 2 errors"
```

All four were true, and all four were out of scope. Nobody assigned a separate task to fix the em dashes first, so reporting was all the agent could do. A failure that keeps coming back shouldn't be explained inside each PR. It should be handled on its own.

## The review agent trusted the check results in the PR body and passed it

The code review of #5 passed in round 1 (must 0, should 0, nit 1). It wrote that the full-check failure "was not caused by this PR and is outside the instructed scope, so I'm not blocking on it." That reasoning was sound.

The same comment also said: "I couldn't run npm myself, so I trusted the check results in the PR body." In other words, the only thing the review agent could see was the commands and numbers written in the body. Without commands and counts in the body, it would have had nothing to review against.

## When the agent couldn't edit the PR body, requests to people leaked into it

In 7f18bb0 the agent wrote that it can't edit the PR body itself, so "please copy this into the body as it is." It also said that if the runner opens a new PR, the body has to say "this PR replaces #5, and #5 is closed."

The body is text people read, yet requests to the runner and to people had crept into it. If there's something the agent can't do, the instructions should rule it out in advance. And a new PR was in fact opened. [#6](https://github.com/KangminNa/KangminNa.github.io/pull/6), [#8](https://github.com/KangminNa/KangminNa.github.io/pull/8), and [#9](https://github.com/KangminNa/KangminNa.github.io/pull/9) went up separately on the same branch. As I write this, #8 is merged and #6 and #9 are open.

| PR | Job | Status on Dec 10 |
|---|---|---|
| #5 | Add the agent-building-loop post | Open |
| #6 | Fix #5 on the same branch | Open |
| #8 | Fix #5 on the same branch | Merged |
| #9 | Fix #5 on the same branch | Open |

## This post took the same road

This post is itself a case of the same problem. After it went up as [#17](https://github.com/KangminNa/KangminNa.github.io/pull/17), the review loop sent it back because it read like a summary of post 6. Every time, the instruction to fix it said "don't create a new PR." Even so, new PRs were opened from [#18](https://github.com/KangminNa/KangminNa.github.io/pull/18) through [#21](https://github.com/KangminNa/KangminNa.github.io/pull/21). So I'm fixing this post by adding a new commit on #17's branch.

That's what I learned here: writing it in the instructions doesn't always make it happen.

## Five things to decide when you give an agent a scope

Each item names the PR it came from.

1. **Make it report in-scope checks and the full check separately.** A check can fail because of files outside the scope. The summary in #5, which gave the result for this post alone and the full result apart, was the easiest to read.
2. **Make it report out-of-scope failures with a fix instead of fixing them.** #2 did that, and it was right. Widening the scope fixes things in one go, as in #3, but it changes a published post, so make it write down how to revert too.
3. **Handle a failure that keeps repeating as a separate task first.** From #2 through #5, 7f18bb0, and e3ffec8, the same report appeared four times. If the em dash fix had been assigned as its own task first, the same report after #5 wouldn't have been needed.
4. **Make it write the check commands and result counts in the PR body.** If the review agent can't run npm, the body is its only evidence (the #5 review). Also say in the instructions that the body is text people read, not a place for requests to the runner (7f18bb0).
5. **Clean up the open PR list regularly.** Even with "don't create a new PR" written down, #6, #8, #9, and #18 through #21 got opened. Don't rely on the instruction alone. A person should sort out which PR replaces which.

## Limits

The events in this post come only from PR bodies, commit messages, and review comments. I didn't read the agents' work logs, and I didn't measure cost or tokens. I didn't count review rounds either. The conclusions come from a few PRs in a single repository, so I can't say they hold for other projects.
