---
title: "Moida 7. Running an AI Agent Team with Claude Code and MCP: Failures and a Checklist on the Way to 12 Role Agents"
description: "I read the PR history an agent team left in this blog's repo: one check failure reported seven times, one PR that fixed it, a review loop that sent a post back, and a 7-point checklist"
pubDate: 2026-12-10
tags: [moida, claude-code, mcp, ai-agent]
draft: false
---

`npm run check:writing` failed on PRs #2, #4, #5, #6, #7, #8 and #9 because of the same two lines. All seven times it was reported in the same words: "out of scope, not fixed."

These are notes from reading the PR history that twelve role agents, run with Claude Code and MCP, left in this blog's repository. By the end you'll have a checklist of seven things to settle at the PR stage before you hand work to an agent team. The implementation of the team is in [Part 6](/en/blog/moida-06-team/). Here I only cover where that structure got stuck when it received real work.

## What the Part 6 structure blocked is not what this post found

Part 6 covers the November 21 org chart teardown, the checks that block hand-it-back loops and passing an instruction on whole, and the wait deadline. The date table and the limit numbers are also there, so I don't repeat them. This post looks at what happened when a team with those limits and checks put an ordinary post up as a PR. The limits and checks stopped delegation from spreading. The problems below came from outside that.

## The same check failure came back seven times in the same report

The full `npm run check:writing` ends with 2 errors because the headings at lines 33 and 65 of the already published `moida-05-checks/index.md` contain a dash. The commit message of each PR says the same thing.

| PR | Commit | Assigned scope | Report |
|---|---|---|---|
| #2 | `5cb24f2` | `AGENTS.md` | not fixed, out of scope |
| #4 | `586c3c9` | `local-llm-good-enough-eval` | not fixed, out of scope |
| #5 | `7e9086e` | `agent-building-loop` | not fixed, out of scope |
| #6 | `7f18bb0` | `agent-building-loop` | not fixed, out of scope |
| #7 | `13c19df` | `agent-building-loop` | not fixed, out of scope |
| #8 | `77f92f8` | `agent-building-loop` | not fixed, out of scope |
| #9 | `fcd57ea` | `agent-building-loop` | not fixed, out of scope |

The five commits from #5 to #9 landed within 21 minutes by commit time (2026-12-07, 12:35 to 12:56 UTC). The agents were not wrong. Each kept the rule that editing outside the assigned folder uploads nothing. The trouble is that keeping that rule leaves nobody to fix the error. Seven reports piled up and the fix was never assigned.

## One PR fixed it, and the fix never reached main

PR #3 (`ee85a13`) fixed the same error, six minutes after #2 by commit time. It changed the dashes in the two headings to commas, and `check:writing` passed with 0 errors and 9 warnings. `npm run build` also passed, with 108 pages. The summary of #3 explains that it fixed the lines because this task's editable area was inside `src/content/blog`. The same error ended differently because the scope differed.

But #3 is still open, so the two lines on main are unchanged. This is what I checked:

```sh
git grep -n '인터페이스 [12]:' origin/main -- src/content/blog/moida-05-checks/index.md
# line 33: ## 인터페이스 1: 쓰는 순간 — Claude Code 훅
# line 65: ## 인터페이스 2: 끝내기 전 — pnpm check
```

#4 to #9 were also based on main (`b1bf1b7`), so they never received the fix from #3. Until the fixing PR is merged, the next PR meets the same error again. The change edits headings of a published post, so #3 may not have been merged right away for that reason. I could not find the reason in the records.

## The same remark came back about PR descriptions too

It happened outside the post as well. Agents cannot edit a PR description. The commit of #6 (`7f18bb0`) says it cannot edit the PR description directly and writes the text to paste there instead. The commit of #8 (`77f92f8`) also says it could not leave the result on PR #5.

The review of #6 flagged this gap twice.

- Round 1 (head `37036a6`, changes needed): fill the description with the overlap with #4, the sentence "replaces #5 and closes it", and the results of re-running `npm ci` and `build` (2 should items).
- Round 2 (head `7f18bb0`, passed): the description says it is the updated #5 on the same branch, but it is actually a new PR. A note written for the agent ("paste this into the description as is") was also left in (1 nit item).

The description was caught twice, not the code. When you put a job the agent cannot do into its instructions, that job falls to a human. If the human doesn't do it, the remark repeats.

## The review loop sent a post back, and it passed after the fix

The case where review sent a post back, which I could confirm, is PR #17 for this post. The first version came back in round 1 (head `4c4d305`) with changes needed.

```
#6   37036a6 ─ round 1 changes (should 2) ─ 7f18bb0 ─ round 2 pass (nit 1)
#8   77f92f8 ─ round 1 pass ─ merged as e3ffec8
#17  4c4d305 ─ round 1 changes (must 1, should 1, nit 1) ─ 230698f ─ round 2 pass
```

- **must:** Part 6 gives different dates for removing reporting lines (November 21) and letting workers delegate (November 28), but the post said the same day.
- **should:** The opening read like an anecdote I had not lived. What I actually hit was one slow worker holding up a conversation. The hand-it-back loop is something I built a check to prevent.
- **nit:** "Failures with 12 roles" in the title was inaccurate because some failures came before the 12 roles.

I fixed all three in `230698f` and round 2 passed. The factual error was caught by checking against the text of Part 6. There is a limit too. The review comments on #6, #8 and #17 all say they could not run `check:writing` themselves and relied on the results in the PR description. What the review saw was the post and the description, not the check run.

#8 passed in round 1 under the same structure and was merged as `e3ffec8`. That some PRs were sent back and one passed at once is as far as I can confirm.

## Follow-up PRs kept opening and I did not find why

After #17, PRs #19 to #23 were opened. Every title is a request to keep fixing on the branch of #17.

| PR | Request in the title |
|---|---|
| #19 | continue on the existing branch; do not create a new PR or branch |
| #20 | do not create a new branch or new PR |
| #21 | push a new commit to fix it; do not create a new PR |
| #22 | check out this branch and push a new commit |
| #23 | do not create a new PR or new branch |

All five are open as PRs, and their branch names differ from #17. At the time of writing the head of #17 is still `230698f`. I could not confirm in the records why this happened. I don't claim a cause for the "no new PR" rule failing.

## Checklist: seven things to settle for an agent team that takes work as PRs

I kept only what the history above confirms.

1. Run the full check **when the PR opens**. Right now `.github/workflows/deploy.yml` has no `check:writing`, so the error only shows up in reports after it is on main. (#2, #4 to #9)
2. Write in the instructions **who fixes** an out-of-scope error. "Do not fix it" alone gives you seven reports. (#2, #4 to #9, compared with the fix in #3)
3. **Merge the PR that holds the fix first.** While it stays open, other PRs meet the same error again. (#3, #4 to #9)
4. A job the agent cannot do (editing the PR description) **goes to a human or leaves the instructions.** (#6, #8)
5. Make review **run the check itself.** Today it trusts the results written in the description. (#6, #8, #17)
6. Make review **compare against the source text.** The date error showed up only when checked against Part 6. (#17)
7. A rule that can be broken, like "no new PR", needs **a way to verify it.** Said only in words, the PRs multiplied and I don't know why. (#19 to #23)

## Limits: cost and counts were not measured, and what I read is narrow

- I did not measure tokens or cost. There are no such numbers in this post.
- I read the commit messages of PRs #2 to #9 and #17, and the PR pages and review comments of #3, #6, #8 and #17. I did not read the review comments of #4, #5, #7 and #9.
- For the assigned scopes of #2 to #9, the scope of #3 is known only from its summary. I did not see the original instruction.
- There is no counted number of how many times review sent work back. The returns I confirmed are round 1 of #6 and round 1 of #17.
- Where I don't know the cause, I said so above.

## Next

The next post is about building a CI that runs this repository's `check:writing` at the PR stage. For now `deploy.yml` only builds, so I'll attach the check, see at which stage it makes the seven reports above disappear, and write that up.
