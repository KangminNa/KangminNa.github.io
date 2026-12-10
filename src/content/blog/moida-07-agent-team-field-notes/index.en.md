---
title: "Moida 7. What 21 AI Agent PRs Showed: Out-of-Scope Check Failures, \"No New PR\" Ignored, Repeated Review Findings"
description: "I read the commits and reviews of agent PRs #2 to #22 run with Claude Code. One out-of-scope dash error blocked 14 PRs, and the no-new-PR rule broke 15 times. Five checks before delegating."
pubDate: 2026-12-10
tags: [moida, claude-code, mcp, ai-agent]
draft: false
---

I read the same error report in 14 PRs. Every time an agent wrote a post and ran `npm run check:writing`, it exited with code 1, and the reason was always two dashes in the headings of a different post.

This is a retrospective on PRs #2 to #22 in Moida, where I handed blog posts to agents. I reread the commit messages and review records and picked what kept repeating. By the end you'll have five checks to run before you hand work to an agent. The team structure and delegation limits are in [Part 6](/en/blog/moida-06-team/), and I don't cover them here.

## One out-of-scope error blocked the full check in 14 PRs

The same thing happened from the first agent PR on December 6, #2 (`5cb24f2`). The full check, run without arguments, reported two errors in the Korean version of `moida-05-checks`.

```text
✗ 오류 [ko:33] 줄표(—, –)는 본문에 쓰지 않습니다. ← ## 인터페이스 1: 쓰는 순간 — Claude Code 훅
✗ 오류 [ko:65] 줄표(—, –)는 본문에 쓰지 않습니다. ← ## 인터페이스 2: 끝내기 전 — pnpm check
오류 2개, 경고 10개 (글 20편)
```

That output is from the body of #6 (`7f18bb0`). The agent made the same call every time: the post is outside the assigned folder, and edits outside it are not uploaded, so leave it alone. Then it wrote in its report that this PR did not cause the error.

I confirmed this report in the commit messages of 14 PRs: #2 and #4 to #16. The agent's call was not wrong. But for a person who receives the same report 14 times, "the full check is always red" becomes the default. A new error would be buried in the same red.

## The fix came six minutes later, but it was not merged

There is one exception. #3 (`ee85a13`) replaced the same dashes with commas at 15:58, six minutes after #2, and the full check passed with 0 errors and 9 warnings. `npm run build` passed too, with 108 pages. That was possible because the folder #3 was allowed to edit was all of `src/content/blog`.

The catch is that this fix rode along in a PR that adds a new weekly news post. On December 10, lines 33 and 65 of `moida-05-checks/index.md` on main (`e81fef1`) still had the dashes. The fix needed two lines, and those two lines were waiting on the merge of another post.

The report in #3 is worth a look too. It wrote that the headings of a published post change, so revert if you don't want that. The agent did not stretch its scope. The file was inside its scope, and it flagged the cost itself. A fix like this should not be mixed into a post PR. It should go in as its own one-line PR straight to main.

## The same review finding came back PR after PR

The dashes were not the only repeat. #6, opened to fix #5, came back from review round 1 (`37036a6`) over its PR body.

| PR | What the review flagged | Evidence |
|---|---|---|
| #6 round 1 | No statement on topic overlap with #4, no note that it replaces #5, "passed in the earlier run" without a rerun | Review comment on #6 |
| #6 round 2 | Body calls #6 an update on the same branch as #5, but it is a new PR | Review comment on #6, branch names |
| #18 round 1 | Title cut off at the first line of the instruction, a message to the runner left in the body, no relation to #17 stated | Review comment on #18 |

The second row is a moment where the agent wrote something untrue. The branch of #5 is `moida/01a2507e…` and the branch of #6 is `moida/01a25081…`. They differ. The agent wrote that they were the same.

The deeper cause is in the first sentence of the #6 commit message: "I can't edit the PR body directly." The #14 commit message says the same. When the review flagged PR body requirements, the agent had no tool to write the body, so it added a section at the end of its answer saying "copy this into the body as is." That section then ended up in the body and became the finding "remove the agent-facing text" (#6 round 2, #18). If you hand over something the agent cannot fix, the finding comes back PR after PR.

## The "do not open a new PR" instruction broke 15 times

Three PRs, #5, #11, and #17, each got five follow-up instructions to fix them. The follow-ups said to continue on the existing branch, and the commit message titles of the PRs after #11 still carry the phrases "without a new PR" and "no new PR". The result is in the PR list.

| Original PR | Follow-up PRs | Count | What stands out |
|---|---|---|---|
| #5 | #6 to #10 | 5 | 21 minutes from #5 `7e9086e` (12:35) to #9 `fcd57ea` (12:56); #6 to #9 are the same `clip` fix |
| #11 | #12 to #16 | 5 | Fixes to the trending post |
| #17 | #18 to #22 | 5 | Rewrites of this post |

Every follow-up PR sits on a different branch from the original. The review of #18 caught exactly that: the instruction said to continue on the branch of PR #17, but a new branch and a new PR #18 were opened.

This record alone doesn't tell me why. One thing is confirmed: one task gets one branch, and one branch becomes one PR. A line in the instruction did not beat that structure. The body of #18 says the agent found the branch holding moida-07 with `git ls-remote` and checked it out. The agent tried to follow the instruction, and the new branch appeared on the upload side.

## This post's own PR took the same road

The first draft in #17 got three findings in review round 1.

| Level | Finding | Reason |
|---|---|---|
| must | Factual error | It called the day I removed reporting lines and the day workers were allowed to delegate "the same day", but Part 6 gives Nov 21 and Nov 28 |
| should | Unsupported anecdote | The intro wrote "handing work back and forth" as if it happened, but Part 6 has only the check built to prevent it, with no record that it occurred |
| nit | Title | "Failures with 12 roles" is inaccurate because failures 1 and 2 predate the 12 roles |

Round 2 (`230698f`) passed it, saying all three were resolved. Even so, #18 to #22 followed. The reason was written in the request to rewrite this post: it was a summary of Part 6 with no new material. I could not find that finding on the #17 page. What the review looked at was the factual error, not whether there was new material. Anything the review criteria don't cover needs a separate human read after the pass.

The rewrite in #18 then got three should findings in round 1. The most painful was the sentence "the upload to the repository was not done at the time of writing." That is a work status in a reader-facing post, and it becomes false once merged. So the Limits section of this post lists only what I did not read, not a work status.

## Five checks before you delegate

1. **Match the reach of the full check to the scope you assign.** Fix a check that fails outside the scope separately, before delegating (#2 to #16).
2. **Ship check fixes as their own one-line PR.** Don't make them wait on the merge of another post (#3).
3. **Verify "no new PR" in the PR list.** Writing it in the instruction was not enough to prevent it (#6 to #22).
4. **Drop what the agent cannot fix from the findings.** Don't hand PR body requirements to an agent that can't write the body (#6, #14, #18).
5. **Keep work status out of the post.** Whether it was uploaded and who uploads it belongs in the PR (#18).

## Limits of this post

- The evidence is the commit messages of PRs #2 to #22 and the PR pages of #6, #17, and #18. I did not read the review comments on the other PRs, so the repeated review findings are cases I read, not a counted total.
- "14" is the number of PRs whose commit messages carry the dash report, and "15" is the number of follow-up PRs. Both were counted from the PR list and branch names.
- I did not measure tokens or cost. I know how many follow-up PRs ran, but not what they cost.
