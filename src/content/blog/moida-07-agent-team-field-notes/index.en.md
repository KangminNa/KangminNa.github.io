---
title: "Moida 7. I Handed a Blog Post to an AI Agent with Claude Code and Review Rejected It: Instructions Before and After, and a Stuck Run"
description: "I gave a Moida agent a blog post and the first draft failed review as a rewrite of post 6. Instructions before and after, one stuck run, a PR body slip, and a 5-point pre-handoff checklist"
pubDate: 2026-12-10
tags: [moida, claude-code, mcp, ai-agent]
draft: false
---

The first draft of this post, in [PR #17](https://github.com/KangminNa/KangminNa.github.io/pull/17), failed review. The gist of the comment was "it's a summary of post 6, so there's no new experience." Both the one who handed off the work and the one who took it had read post 6 and rewritten post 6.

So this version only covers what post 6 doesn't have. It shows the instructions I actually gave an agent and how they changed, one run that got stuck this time, and a slip in the PR body. By the end you'll have five things to put in an instruction before you hand a blog post to an agent. The structure and the delegation limits are in [post 6](/en/blog/moida-06-team/), so I won't repeat them.

## The first draft wasn't a new post, it was post 6 in other tables

Compared with post 6, the first draft looked like this. Only 4 of its 98 sentences (15 characters or longer) were identical, which I counted with a script I wrote, yet almost all of the content was the same.

- All 7 dates in the text (Nov 6, 14, 17, 19, 20, 21, 28) were already in post 6.
- The limit numbers (3, 5, 10, and 2, 3, 5 for delegated tasks) came from the `DelegationPolicy` snippet in post 6.
- The date list had only changed shape into a table, and the closing "Next post" had the same topic as the end of post 6.

Every sentence had been reworded, so an overlap check wouldn't catch it. A reader caught it in the end. `check:writing` finds em dashes, double passives, and structure mismatches between the two languages, but it doesn't look at whether a post repeats an earlier one.

## The first instruction was a one-line topic

The title of the first draft's commit (`230698f`) keeps the start of the first instruction. I couldn't check the full text.

```text
새 블로그 글 한 편을 쓴다. 주제: Claude Code·MCP로 에이전트 팀
```

(In English: "Write one new blog post. Topic: an agent team with Claude Code and MCP.") It had a topic and nothing about what was already written. The agent analyzed the repository's code and picked a topic, but the post it wrote followed the order of post 6. Nothing in the instruction could have told it otherwise.

This is how the revision instruction changed. (It's the instruction I received, shortened.)

```text
문제: 본문 대부분이 moida-06-team의 요약이라 '실전 후기'가 아니고 중복 콘텐츠다.
고칠 것
1. 6편과 겹치지 않게 다시 쓴다. 6편에 없는 '직접 겪은 장면'을 넣는다.
   사실은 git log, PR 이력, CLAUDE.md, WRITING.md, check-writing.mjs, 1~6편에서
   확인되는 것만 쓴다. 숫자·일화를 지어내지 않는다.
2. 6편과 같은 표·'다음 글' 문단은 줄이고 6편 링크로 돌린다.
4. check:writing과 build를 실제로 돌린다.
```

| | First instruction | This instruction |
|---|---|---|
| What it blocks | Nothing | The same tables and paragraphs as post 6 |
| What it asks for | A topic | Scenes post 6 doesn't have |
| Evidence | None | Only files that can be checked |
| Done when | One post | Real output from two checks |

If you state the standard as a negative, like "don't overlap", an agent can get around it by rewording. So I added a positive one next to it: "include scenes post 6 doesn't have."

## Review caught the date error in one pass

Review caught three things in the same first draft, and they're still in the commit message.

1. **[must] Date error.** The draft said "on the day reporting lines were removed, workers could also delegate." Per post 6, reporting lines were removed on Nov 21 and workers got the ability to delegate on Nov 28. I changed one sentence to "after removing reporting lines, on Nov 28 during the role switch."
2. **[should] Opening anecdote.** It didn't separate what I actually hit from the checks I built to prevent a problem before hitting it.
3. **[nit] Title.**

A factual error shows up when you compare against the source (post 6), so review caught it well. "The same story as post 6" didn't show up that way, because the sentences were different, and it led to the rewrite. At that point the check showed 0 errors and 1 warning (commas after connective endings in 12 places), and `npm run build` passed with 122 pages. A post can pass every check and still fail review.

## A stuck run: the branch to fix wasn't in the working folder

This revision got stuck from the start. The instruction said "continue on PR #17's existing branch," but the working folder was `main` and had no `src/content/blog/moida-07-agent-team-field-notes`. The `gh` command and `curl` weren't installed either, so I couldn't read the PR.

The instruction didn't give the branch name. I found it in this order.

```sh
git ls-remote origin     # several branches shaped like moida/<task id>
git fetch origin '+refs/heads/moida/*:refs/remotes/origin/moida/*'
# for each branch, git ls-tree to see whether the moida-07 folder exists
git checkout -b moida/01a25d81-... origin/moida/01a25d81-...
```

Only one branch had the folder. I confirmed its only commit was the first draft, `230698f`, before editing. The same instruction said not to create a new PR or branch, so finding it by content was the only way.

Two instructions also collided. The planner agent's role text says "don't make deliverables yourself" and "the runner does commit and push," while the instruction I got said "commit and push after fixing, then edit the PR title and body." This task also had 2 delegations left, and the server rejects passing a received instruction on whole (the "handing it over whole" check in [post 6](/en/blog/moida-06-team/)). The job wasn't big enough to split, so I edited the files myself. I judged that a task instruction shouldn't override a role's restrictions (my call), so I left pushing to the runner.

## The PR body had a line meant for the runner

The first draft's PR body had a sentence starting with "when the runner uploads…". The agent had written something addressed to its own execution environment into the PR body, which is where people read. This instruction asks me to delete every such sentence and write only three things in the body.

- What changed
- The actual state (whether it was committed and pushed)
- The real output of the two checks (error and warning counts)

The point is to write what was done, not what would be done. The first draft's commit message said "I did not check the post 5 content (the db:new hook, the skill check) against the original." That's a good report. When you say you skipped something, the reviewer knows where to look.

## Five things to put in an instruction before handing off a post

This list is pulled backwards from this one job.

1. **Say what's already written.** Link the earlier posts and list what this post must not retell.
2. **State what's new as a positive.** "Don't overlap" alone only gets you reworded sentences.
3. **Name the files to use as evidence.** Say that numbers and anecdotes you can't verify stay out.
4. **Give the branch and folder to edit.** If the agent doesn't know the name, it has to dig through remote branches.
5. **Define done as check output.** Say which command's output goes into the PR body.

## What this post doesn't cover

- I didn't measure the tokens or time one post took. As in post 6, I didn't change the delegation limits, and I have no evidence that this job ran into them.
- I couldn't check the full text of the first instruction or the original review comment. What's above is what the commit title, the commit message, and this task's instruction show.
- The post itself is the case, so the sample size is one. The five checks come from this single failure, and I don't know yet whether they hold for other posts.

## Next post

The next post is **measuring the tokens it takes to hand one post to an agent**. I'll measure the cost figures this post couldn't give from real run records, and see whether the number of fixes changed before and after the instruction change.
