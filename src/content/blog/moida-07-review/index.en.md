---
title: "Moida 7. Letting AI Review AI Output: Per-Criterion Scores and a Three-Round Review Loop"
description: "Once the team lead was gone, who reviews an AI agent's work? A worker other than the one who submitted it scores each completion criterion, and the server runs a review loop."
pubDate: 2026-12-13
tags: [moida, ai-agent, architecture]
draft: true
---

In [Part 6](/en/blog/moida-06-team/) I removed the team lead. So who does the review the lead used to do? **If an AI reviews another AI's output, how far can you trust it?**

There are three answers. A worker other than the agent that submitted the job does the review, it leaves a score for every completion criterion, and the server runs rounds until the work is fixed or the round count runs out. This post walks through those three, following the code and the commits in order.

[그림 필요: Flow chart of the whole review loop. Worker result → machine check → review score → Moda's judgment → pass goes to the card, anything to fix goes to the next round]

## A worker other than the submitter does the review

The hooks and checks in [Part 5](/en/blog/moida-05-checks/) only look at what code can verify. Whether a piece of writing reads well, or whether it did what was asked, can't be measured by code, so an AI looks.

There is one rule for choosing the reviewer: **a worker other than the agent that submitted the job**. If you review your own output, you miss the same gaps twice. A team lead used to be enough, but with no reporting lines only the condition "someone other than me" is left.

| With a team lead | Now |
|---|---|
| The lead reviews the member's output | A worker who didn't submit it reviews |
| The lead comments in words | A score for every completion criterion |
| The lead decides whether to fix | The server's review loop decides |

## The verdict leaves a score for each completion criterion

Part 6 said that each completion criterion gets a 1 to 5 verdict (`task.verdicts`, append-only). The reviewer doesn't stop at "looks fine". It scores every criterion.

The criteria are set when the job is handed out. Since commit `51da6ec` on December 8, you have to set a plan with `set_plan` (why, steps, who, what, goal) before `delegate_task` works, and each subtask must carry the plan's step number (`step`). [확인 필요: where the completion criteria are set and what the reviewer scores against]

```ts
// Illustration only. These are not the real task.verdicts columns [확인 필요: task.verdicts schema]
{
  criterion: string,   // one completion criterion
  score: 1 | 2 | 3 | 4 | 5,
}
```

Verdicts are only appended, never edited. That way you can trace later why a score changed. Whether agent scorecards are built from these records is [확인 필요: whether scores come from verdict records]. The score that counts as a pass is [확인 필요: pass threshold score].

## The server runs machine check, review score, and Moda's judgment as one loop

Commit `a365f5ba` ("Moda 2 S4a") on December 2 introduced a single review loop. One round has three slots.

1. **Machine check.** Things code can verify come first. [확인 필요: what the machine check covers and what happens on failure]
2. **Review score.** The reviewer worker leaves a score for each completion criterion.
3. **Moda's judgment.** The lead (Moda) reads the check result and the scores, then decides. If something needs fixing, it opens a fixed round. [확인 필요: the full set of choices Moda's judgment has]

Two constants in the code set the round count. The snippet is from current code (main). I'm not claiming the values were the same at commit time.

```ts
// apps/server/src/modules/task/chat/review-loop.policy.ts (current code, shortened)
ROUNDS_DEFAULT = 3;  // default for the lead's review_rounds
ROUNDS_MAX = 5;      // review_rounds is 1 to 5
```

As the code comment says, `review_rounds` counts all rounds including the first. At 3 that is the first try plus two fixes. 1 means no fixes at all, and 5 allows the most.

On December 8 I settled one more thing. `review_rounds` is not a cap but the number of rounds that run. If a round passes, the loop ends early, and the person gets only the best round as a card. The same day I added a request budget (`turn_minutes`, `turn_tokens`, `turn_runs`). When it runs out, the server's `TurnBudgetJob` stops the request. I haven't read that commit to the end, so the details are left as [확인 필요: details of budget alerts and stop rules].

[그림 필요: Console screenshot. A conversation screen that shows only the last round of the review loop (commit 7138968, [확인 필요: full 40-character sha])]

## Only the fixed result reaches the person

The first version had a gap. A round that was only waiting for approval had already put an approval card in front of the person, even if the reviewer then found something to fix. The person stood at the approve button knowing the result would change.

Commit `5630133` on December 7 ("review feedback: approve only the fixed result") changed that. Even for a round waiting only for approval, if the reviewer or Moda's judgment finds something to fix, the server withdraws the pending approval and the job, and opens a fixed round. The changes are in `review-loop.policy.ts` and `chat-result.service.ts` (a `withdraw` was added).

| Situation | Before | After |
|---|---|---|
| Something to fix appears while waiting for approval | The approval card stays | The approval and the job are withdrawn, and a fixed round opens |
| The card the person sees | May show the result before fixing | Only the card of the fixed result arrives |

A review is only useful if the person looks after it. Getting that order right took server code.

## The cost: AI review is wrong sometimes, and rounds cost money

- **The same model can miss the same things.** Even when a worker other than the submitter reviews, a model from the same family shares similar blind spots. I haven't measured how many it catches. [확인 필요: agreement rate between review scores and human judgment]
- **Every round costs tokens.** At the default 3 rounds, one request can run three times in the worst case. The budget (`turn_minutes`, `turn_tokens`, `turn_runs`) caps it, but how the values were chosen is [확인 필요: basis for the budget values].
- **What the machine check can't see rests on scores.** A 1 to 5 score is coarse, and if a criterion is vague the score is vague too. Half of a good review is writing criteria that can be judged yes or no.
- **The person's seat didn't shrink.** The person is only asked to approve the card of the fixed result. [확인 필요: whether actions that change the outside still go through approval after a review passes]

One more thought. AI review doesn't replace human review. It's closer to a sieve that removes the obvious flaws before a person looks. (My judgment.)

## Next post

The next post is [확인 필요: topic of post 8].
