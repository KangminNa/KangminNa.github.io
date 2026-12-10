---
title: "Moida 7. Running an AI Agent Team with Claude Code and MCP: Failures and a Checklist on the Way to 12 Role Agents"
description: "Field notes from nine PRs of running 12 role agents: a full check that failed seven times for the same reason, five PRs split in 21 minutes, review loops and repeated comments, and a 7-point checklist"
pubDate: 2026-12-10
tags: [moida, claude-code, mcp, ai-agent]
draft: false
---

On December 7 at 12:35 UTC, an agent opened a blog post as PR #5. I then asked for one fix to a code example in that post, and four more PRs showed up within 21 minutes. All four held the same fix, and all four were on new branches.

These are field notes from running role agents with Claude Code and MCP in Moida, collected from what PRs #2 to #9 and #17 left behind. By the end you'll have a checklist of seven things to settle before you hand repository work to an agent. Why the team is built the way it is lives in [Part 6](/en/blog/moida-06-team/). Here I only cover where that structure kept snagging once it did real work.

## The Evidence Is Nine PRs, Nothing More

I used the bodies, commits, and review comments of PRs #2 to #9 and #17. They're all PRs in the same repository, and I give the commit hash next to each one. Times are UTC, as GitHub records them.

The limit numbers and date tables are in Part 6, so I won't repeat them. I still didn't measure tokens or cost. To avoid inventing numbers, I only used what the records confirm: PR counts, timestamps, and check results.

## Case 1. The Full Check Failed in Seven PRs for the Same Reason

This repository has `npm run check:writing`, which checks the writing rules. Run without arguments, it checks every post. Here are the full-check results as written in each PR body.

| PR | Commit | Full `check:writing` | Errors · warnings |
|---|---|---|---|
| #2 | 5cb24f2 | exit code 1 | 2 · 9 |
| #3 | ee85a13 | pass | 0 · 9 |
| #4 | 586c3c9 | exit code 1 | 2 · 10 |
| #5 | 7e9086e | exit code 1 | 2 · 10 |
| #6 | 7f18bb0 | exit code 1 | 2 · 10 |
| #7 | 13c19df | exit code 1 | 2 · 10 |
| #8 | 77f92f8 | exit code 1 | 2 · 10 |
| #9 | fcd57ea | exit code 1 | 2 · 10 |

Seven of eight PRs failed on the same two errors. The cause is the dash character in two headings, on lines 33 and 65 of the Korean version of the already published `moida-05-checks`. None of these PRs introduced it.

The agents all made the same call. They could only edit their own folder, so they left `moida-05-checks` alone. The PRs that wrote a post reported a separate result for just their own post (0 errors). Staying in scope was correct. The price was a full check that stayed red in seven PRs.

PR #3 was the exception. It swapped the dashes in the two headings for commas and got the full check to pass. Its body said "the headings of a published post change, so revert it if you don't want that." But #3 is still open. When I run the full check on main (e81fef1) today, December 10, the same two errors come back.

A scope limit keeps an agent from touching the wrong files. The same limit made every PR re-report an error that was already on main. Opening a small PR for just that cause, and merging it first, would have been the cheapest fix.

## Case 2. I Said No New PRs, and Four More Appeared

#5 still needed one fix: in the example code in the post, tool results should go through `clip` to be truncated. Each instruction included the sentence "don't open a new PR, commit to the same branch" (it's still in the titles of #7 and #8). This is what came out.

```
12:35  #5  post added (7e9086e)      branch 01a2507e
12:37  #6  clip fix (7f18bb0)        branch 01a25081
12:41  #7  same fix (13c19df)        branch 01a25084
12:43  #8  same fix (77f92f8)        branch 01a25086
12:56  #9  same fix (fcd57ea)        branch 01a25092
```

#5's branch name starts with `moida/01a2507e-…`. #6 to #9 are all on different branches. So the fix didn't stack up on one PR. It split into four. The records show these traces:

- The review comment on #6 (round 2) pointed out that the body said "same branch as #5, so #5 is the updated PR" when it was really a new PR.
- The body of #8 said the fix was already done and it hadn't changed any code, yet a new PR was opened.
- The review comment on #9 said it was opened on a new branch instead of #5's branch, and told the admin to check before merging.

I can't tell from these records why the runner created new branches. What's confirmed is that one sentence in the instruction didn't protect the PR count. An agent given the same job five times produced a reasonable result each time, and each review passed on its own. What went wrong wasn't any single PR. It was the sum of them.

## Case 3. The Review Loop Sent the Work Back

Two PRs came back once each from the review loop.

| PR | Round 1 | Round 2 |
|---|---|---|
| #6 | changes needed (head 37036a6, should 2) | pass (head 7f18bb0, nit 1) |
| #17 | changes needed (must 1, should 1, nit 1) | pass (head 230698f, 0 comments) |

PR #6's round 1 had two comments.

- It never said whether the topic overlapped with PR #4 (`local-llm-good-enough-eval`), which was still open.
- It never said that this PR replaces #5 or that #5 should be closed.

The same comment also flagged that, after `npm ci`, the checks and the build weren't rerun and the body just said "passed in the previous run." The agent fixed it on the same branch and passed round 2 (head 7f18bb0). The remaining nit asked to remove the wrong description in the body and agent-facing wording like "please copy this into the body as is."

This PR #17 went through the same path. The PR body records three comments in round 1. They were a date error (must), an anecdote in the intro that told something I never went through as if I had (should), and the title (nit). The round 2 comment (head 230698f) said it checked the dates and limit numbers against the Part 6 text and they matched. Someone other than the writer caught a date that a person would easily miss by lining it up with the source. I saw the value of splitting the author from the reviewer in this scene.

The review wasn't all-seeing, though. The same round 2 comment said it couldn't check the Part 5 content (the db:new hook, the skill check) against the source. A review sees as far as the instructions and the records reach.

## Case 4. The Same Comments Came Back in Every PR

Across review comments and PR bodies, near-identical comments showed up in several PRs.

| Repeated comment | PRs |
|---|---|
| Couldn't run the checks directly | #5, #6, #7, #8, #9, #17 |
| Passed in the previous run, not rerun | #2, #4, #5, #9 |
| An agent can't edit the PR body | #6, #8 |


- **I couldn't run the checks myself.** Six review comments, on #5, #6, #7, #8, #9, and #17, all said they couldn't run the checks directly. The evidence was the PR body or CI records, and only #9 read the diff and the head files. What the review saw wasn't the check. It was the text describing the check.
- **It passed in the previous run, and I didn't rerun it.** The bodies of #2, #4, #5, and #9 described the build this way. The review of #6 named exactly this sentence as something to fix.
- **An agent can't edit the PR body.** The bodies of #6 and #8 ask a person to copy the check results into the PR description. If the job includes changing the PR body, that sentence is just handing the work off.

The comments were new in each PR, but their content was the same. If they don't make it into the instructions, they'll come up again in the next PR.

## A 7-Point Checklist

Here are the cases again, in the order you'd build things.

1. If the full check fails for a cause outside the PR, merge a small PR that fixes only that cause first. Otherwise, put "this PR didn't cause this failure" and where the cause is on the first line of the PR body.
2. In a fix instruction, write the target branch and head commit, and count the open PRs after the work to make sure they didn't grow.
3. Rerun the checks and the build on the new commit, and write the command and the error and warning counts in the body. "Passed in the previous run" doesn't count as evidence.
4. Have the review compare the work against the completion criteria and the source text (here, Part 6). Comments apply to the PR body as well as the post.
5. Put any comment that appeared twice in review into the instructions. No agent-facing wording, and naming the PR you replace and the PR to close, are examples.
6. For things an agent can't do (editing the PR body), don't tell it to ask a person to copy text over. Write it into the instruction as something the runner does.
7. Measure agent team cost starting with tokens per job. This post has no such number.

## Limits of This Post

- The evidence is nine PRs in this blog's repository. Most of the work was writing posts, so I can't say the same things show up at the same rate in code PRs.
- I couldn't read the original text of the round 1 review comment on PR #17. I only confirmed its three comments from the PR body and the round 2 comment.
- I don't know why the branches split in Case 2. I only confirmed from the records that they did.
- There are no statistics on cost, tokens, or failure counts. Every number I used is a value found in a PR body or in GitHub's records.

## Next Post

The next post is **how to attach a fix instruction to an existing PR's branch**. I'll write up whether the PR count really stays flat when the instruction names the branch and head commit. I haven't run that experiment yet, so if it turns out badly, I'll write that down as is.
