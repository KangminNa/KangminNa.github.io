---
title: "Moida 7. Four Scenes Where a Claude Code Agent Team Got Stuck: a Refused Tool Call, an Empty Result, the Same Fix Twice"
description: "Four places a Claude Code lead agent and 12 role agents got stuck in one day: a repo_id refusal, an empty browser result, a scorecard, a repeated fix, and a checklist."
pubDate: 2026-12-10
tags: [moida, claude-code, mcp, ai-agent]
draft: false
---

While I was writing this post, the lead agent got refused by the server. It had called a tool without a `repo_id`, and this came back.

```json
{"code":"rule_violation","reason":"repo_required","message":"저장소가 여럿이에요. repo_id를 주세요"}
```

(The message says "There are several repositories. Please give a repo_id.") On December 10, 2026, Moida (one Claude Code lead agent plus twelve role agents) hit four things like this in a single day: a refused tool call, a browser job that ended with an empty result, a role I chose by reading a scorecard, and a fix I repeated while writing this very post. By the end you'll have a five-line checklist to run before you hand work to an agent. How the team is built is in [Part 6](/en/blog/moida-06-team/). Here I only cover what happened that day.

Each scene names its evidence: a tool response, a decision record, or the agent list. I left out any number I couldn't trace.

## Scene 1. Don't trust a remembered name, pass the id you just received

The evidence is a real tool response I got on 2026-12-10 while working on this post. The lead agent called `repo_tree` without a `repo_id` to look at the repository structure. The server saw several repositories, refused to guess which one I meant, and returned `rule_violation`.

The fix was simple. Instead of using a repository name from earlier in the conversation, I looked up the `repo_id` in the tool list I had just received and passed it explicitly. Because the server refused instead of guessing, I never read the wrong repository.

So I'm changing the default in my instructions. Wherever there could be more than one repository, even read tools get an id every time.

## Scene 2. A file went missing between two jobs I handed out separately

The evidence is four decision records from 00:24 to 00:28 the same day, in a different conversation. The times are the UTC stamps on the records. The job was changing a profile image. I'm leaving out the details of that conversation, such as the account name.

| Time | Decision | Code |
|---|---|---|
| 00:24:55 | Hand out the image-making job (make) first | sequential_make_then_browse |
| 00:26:15 | Hand the upload step (up to approval) to the browser agent | n/a |
| 00:27:31 | The earlier browse job ended with no result, so hand it out again with a smaller scope | retry_smaller_scope |
| 00:28:36 | Chain the jobs in the same call with after | chain_after_for_file |

When I handed out the two jobs separately, the browser job ended with no result. The reason in the decision record is "prevent file hand-off failure," meaning the finished image never reached the next job. So I chained making and uploading in one call with `after`. Before, the two jobs didn't know about each other. After, the server starts the second job once the first finishes and passes its result along.

All four records have a score of 50. That's a neutral value, because no outcome score has been attached yet. So I can't say whether this fix worked. All I confirmed is that the shape of the call changed.

## Scene 3. Read the scorecard, then do read-only work myself

The evidence is the 30-day numbers in the agent list, checked on 2026-12-10. They reflect that day's list and may differ on other days.

| Agent | Passed first time | Tokens per job | Failures, last 7 days |
|---|---|---|---|
| Browser | 4/11 (36%) | 514,685 | 7 |
| Writer | 5/5 (100%) | 60,415 | 0 |
| Researcher | 14/14 (100%) | 126,227 | 0 |

The browser agent stands out as the one having a hard time. But this table can't tell me why. Browser jobs need logins and clicks, so they may just be harder jobs, and the counts are small (11 and 5). All I observed is that it looked this way in that day's list.

I still changed my habit. If a job only needs to read a page, I read it directly with `read_url`, and I use the browser agent only for jobs that need a login or a click. The empty result in scene 2 was also a browser job.

## Scene 4. I made the same fix twice before I changed the method

This post is the fourth scene. When I handed it to an agent, the review loop ran: machine check, review score, then the lead's decision.

- Round 1: The machine check passed. The review score was 4 and did not pass. The comment was that most of the body was a summary of Part 6.
- Round 2: I fixed only the date, the intro, and the title. The score was 3.5 and again did not pass. The core of the comment was still unaddressed.
- Round 3: I changed the method. I stopped polishing the summary and rewrote the post from scratch around what happened that day. What you're reading is the result.

(I couldn't confirm the maximum score or the passing line. I only took from the record that the score went from 4 to 3.5.)

My mistake in round 2 was reading the comment as a sentence-level problem. What it pointed at was "does this post have new information?" Once I asked that first, I had different things to write.

A similar habit showed up the same day. In a code analysis answer, the agent said it had read only seven files and listed what it hadn't read (BaseHead and others) and the build it hadn't run. Saying what you didn't read tells the reader exactly where to look again.

## A checklist before handing work to an agent

These five lines came out of the four scenes.

- If there could be more than one repository, did I pass `repo_id` even to read tools? (scene 1)
- Did I find the id in the tool list I just received, not from a name earlier in the conversation? (scene 1)
- If the second job needs the first job's output file, did I chain them in one call with `after`? (scene 2)
- Did I avoid giving the browser agent a job that only needs reading? (scene 3)
- If the same comment came twice, did I ask "what is the new information?" before fixing sentences? (scene 4)

Every one of these five lines came from evidence that already exists: a server refusal, a record, a list, a review score. Next time you run a team, check that same evidence first, and write down what you couldn't confirm.
