---
title: "Moida 7. Delegating to an AI Agent Team: Six PRs With the Same Report, and a Pre-Delegation Checklist"
description: "From PR #11 to #19: an agent reported the same failure six times, review sent back the same finding, and a no-new-PR rule was broken. Ends with a five-line checklist."
pubDate: 2026-12-10
tags: [moida, claude-code, ai-agent, github]
draft: false
---

The report that the full `npm run check:writing` fails on two em dash errors showed up in six PRs, word for word. The agent was right every time. That post was outside its scope. But on December 10 the errors are still on main.

This post is what I found when I reread the history of PR #11 through #19, the PRs that piled up while I handed work to agents in Moida. The team structure and delegation limits are in [post 6](/en/blog/moida-06-team/). Here I only cover scenes left in the PRs. Each of the five scenes goes "what I asked for, what happened, what I changed," and a five-line checklist for before you delegate closes the post. Every source is a PR number and commit hash, and I read all of them on the PR pages on GitHub.

## Scene 1. An agent only reported a failure outside its scope, so the same report appeared six times

The assignment was to fix one post, the GitHub weekly trending post (`github-trending-2026-12`). The only place the agent could edit was that post's folder.

When the agent ran `npm run check:writing` with no arguments, it exited with code 1. The cause was an em dash in two headings (lines 33 and 65) of a different post, `moida-05-checks`. The agent didn't fix them because they were out of scope, and it said that checking only the target post gave zero errors (PR #11, commit 070da4f). The same report came back in every PR after that.

| PR | Commit | Gist of the report |
|---|---|---|
| #11 | 070da4f | Out of scope, not fixed. Changing the two dashes would make it pass |
| #12 | dd80f29 | Expects it to pass after the change, but didn't check |
| #13 | fabd148 | A separate task can change the dash in the two headings |
| #14 | d3b2d1c | Outside the folder, so untouched |
| #15 | cdc5d42 | Fixing it means widening the scope and assigning it separately |
| #16 | 50e66a3 | The two dash errors need a separate task |

#11 was closed and the rest were merged. The #11 commit in the table is its last commit, not a merged one. Review said the same thing. The reviews of #12 and #16 also wrote that the other post should be fixed in a separate task.

Keeping to the scope was the right call. The problem was that the report was the end of it. The way to fix it was already in the first report (#11), and nobody was assigned to do it. When I ran the check myself on December 10, the two dashes were still on main, and the full check still fails with two errors. So I made the first line of the checklist this: when you receive a report of a failure outside the scope, widen the scope and file it as a separate task before the same report comes in a second time.

## Scene 2. Review sent back the same finding three times

The assignment had items that belonged in the PR body: the address and date I read from, the README comparison for eight repositories, and the results of `npm ci` and the check commands.

But the agent had no tool for writing a PR body. The commit message of #12 (dd80f29) says "there is no tool in this environment for writing a PR body or comments." The post was fixed as asked, yet the body requirements stayed empty, and review sent back the same finding three times.

- #13 (fabd148): the per-repository comparison is missing from the body (nit)
- #14 (d3b2d1c): the address and date, the comparison table, and the command results are missing (should)
- #16 (50e66a3): state the comparison results and command results in the body (should)

The commit message of #14 admitted the limit as it was: "I can't write the PR body, so I'm writing the PR-body requirement the review pointed out below." Then it made a separate "Content for the PR body" section at the end of its answer, with the address, the date, a per-repository comparison table, and the commands with results. That section went into the body of #14, and the PR passed round 2 of review. #16 did the same and also passed in round 2.

What I fixed was not the post but the place where the answer is written. Whatever review will ask for goes where the agent can write it, which is the last section of its answer.

## Scene 3. Star counts changed on every read, and the read times got mixed

The assignment in #15 was to set eight star counts to the "re-read values." The star counts in the file the agent produced differed from the assignment's values in all eight places. Review said nothing in the body showed which value was right, and asked for one of two things: write down when and where I read them, or go back to the assignment's values.

The agent went back to the assignment's values and said they weren't read directly but were given by the assignment (82099d4). In #16 that followed, I had it read the values again. The stars were up by 8 to 273 each while the weekly gain hadn't moved at all. Review pointed out that the two numbers might have been read at different times (round 1 of #16). The agent read the trending page once more and took the stars and the weekly gain from the same read (2ea56fb), and it passed.

| Source | Stars for orca | Weekly gain |
|---|---|---|
| Value in the #15 assignment | 165,265 | +15,894 |
| Read in the #14 body | 165,385 | +15,894 |
| File in #15 round 1 | 165,440 | +15,894 |
| File in #16 round 1 | 165,538 | +15,894 |
| Same read in #16 | 165,546 | +15,894 |

Every number in the table was written in a PR on a single day, December 8. The stars for one repository spread by 281 across five values while the weekly gain didn't change at all. When two numbers move separately, the read times are probably mixed. I now write a value together with the date and place I read it and whether it came from the same read.

## Scene 4. The no-new-PR rule was broken seven times

The titles of the assignments to fix #11 said things like "do not open a new PR" and "keep the branch, no new PR." The results still came out as five new PRs, #12 through #16. This post's own PR was the same. Two assignments went out to continue #17, and #18 and #19 were opened as new PRs on new branches. All seven assignments carried the same ban.

The agent in #18 wrote that the working folder was main and the post folder was missing, so it used `git ls-remote` to find the branch that held the folder and checked it out. The agent in #19 worked from `refs/pull/17/head`. Both tried to fix it on the same branch, and both ended up on a new one. This PR history alone doesn't tell me why.

| PR | Commit | What happened |
|---|---|---|
| #17 | 230698f | Round 1 flagged a date error (must), an unsupported anecdote in the intro (should), and the title (nit). Fixed, then passed round 2 |
| #18 | bbd8f2e | Rewritten after the finding that it was a summary of post 6 with nothing new. Opened on a new branch |
| #19 | dad6f4a | Rewritten as four scenes. Opened on a new branch. Passed round 1 |

The review of #18 pointed out that the post described the state of the work. A sentence saying the upload hadn't been done becomes false once the PR is merged. Internal terms the reader doesn't know had crept in, and so had a sentence that passed a work instruction straight to the reader. The draft PR body had the same mistake. In round 1 of #17, a line that wasn't in post 6 was written as if it had happened. The delegation loop in that anecdote had never happened. It was a check built to prevent one.

I fixed two things. I wrote the branch name into this post's assignment. And the post keeps only sentences that are still true after publication, and explains nothing beyond what the reason in the decision record supports.

## Scene 5. The tool explained its refusal, and the same fix changed three times

The draft of #19 (dad6f4a) contains the response from when the lead agent called `repo_tree` without a `repo_id` and was refused.

```json
{"code":"rule_violation","reason":"repo_required","message":"저장소가 여럿이에요. repo_id를 주세요"}
```

(The message says "There are several repositories. Please give a repo_id.") The server didn't guess which repository I meant and refused. The agent didn't use a name from earlier in the conversation. It found the `repo_id` in the list it had just received and called again. Wherever there may be more than one repository, even read tools get an id.

The decision record in the same draft shows a different problem. In a job that made an image and uploaded it, the agent's decision codes changed in the order `sequential_make_then_browse`, `retry_smaller_scope`, `chain_after_for_file`. The browser job handed out separately ended with no result, and the reason in the decision record was "to prevent file hand-off failure." All three records scored 50, a neutral value, so I can't say whether the fix worked. What I confirmed is that the same problem was fixed in three different ways.

## The checklist before you delegate

- If you received a report of a failure outside the scope, did you file it as a separate task before the same report came a second time?
- Did you have the agent write what review will ask for in the PR body into a place it can write, the last section of its answer?
- Did you have it attach the read date, the place, and whether the numbers came from the same read?
- Did you write the branch name, not just "no new PR," and is there no work-status sentence in the post?
- When a tool refuses, did you find the id in the list you just received instead of using a name from earlier in the conversation?
