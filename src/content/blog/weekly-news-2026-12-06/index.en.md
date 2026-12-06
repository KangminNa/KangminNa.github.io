---
title: "Coding Agent Weekly News, Dec 6: Permission Bypass Attacks, PR Auto-Approval, VS Code 1.148"
description: "Coding agent news for Nov 28 to Dec 6: a report that deny rules can be wiped, Claude Ship, VS Code 1.148, Vercel MCP, and a Copilot billing change."
pubDate: 2026-12-06
tags: [weekly-news, coding-agent, mcp, security]
draft: true
---

**In one line**: Tools moved toward agents that approve PRs and run long sessions. That makes it more important to decide where permission rules are pinned.

Six items I read from Nov 28 to Dec 6. Most have a single source, so I write "according to reports." Some were announced before Nov 28, and I say where I couldn't read the original.

## Permission bypass attacks go after deny rules

According to reports, permission bypass attacks on coding agents were laid out on Nov 24 to 26. Answering a permission prompt or compacting context can wipe deny rules, and a summary written by the model can be treated like user input. The suggested fix is to pin the must-have deny rules in managed settings. I couldn't read the CSA note and paper the article cites. ([source](https://aiagentstore.ai/ai-agent-news/topic/coding/2026-12-01))

## Claude Ship recommends starting in observe mode

Anthropic reportedly put PR Steward and Claude Approvals (both beta) together with Code Review (GA) on Nov 23. It reviews and fixes GitHub PRs, and approves them when policy allows. The advice to run it in observe mode before auto-approval is the practical part. ([source](https://aiagentstore.ai/ai-agent-news/topic/coding/2026-12-01))

## VS Code 1.148 tidies up the agent session environment

The Nov 25 release added Dev Container creation for agent sessions, keepAwakeWhileWorking (preview), and Agent Host Protocol 1.1.0. ([source](https://aiagentstore.ai/ai-agent-news/topic/coding/2026-12-01))

## Vercel MCP gets four AI Gateway tools

According to an article on the changelog (Dec 2), tools for text, image, decision, and extraction were added. They use your existing Vercel MCP login with no separate API key, and cost comes out of the team's AI Gateway credits. Install with `npx -y add-mcp https://mcp.vercel.com -g`. I couldn't read the changelog itself. ([source](https://appdevelopermagazine.com/vercel-mcp-adds-ai-gateway-models-for-coding-agents/))

## Copilot code review billing changes on Dec 30

Organizations that haven't picked a billing method will be billed from Dec 30, for organizations that own repositories. If you run one, check the settings before then. ([source](https://aiagentstore.ai/ai-agent-news/topic/coding/2026-12-01))

## OpenHands makes self-hosting and integration easier

Agent Canvas and Agent Server were released and the Software Agent SDK was updated, reportedly making self-hosting and MCP/ACP integration easier. I couldn't confirm the details.

## Treat trending repo star counts as a rough guide

From agents-radar's automated reports (Dec 5 and 6): affaan-m/ECC about 317K, NousResearch/hermes-agent about 268.6K, browser-use about 122.8K, claude-mem about 121.8K, mem0 about 70.1K. The two reports ([#1252](https://github.com/kouweizhu/agents-radar/issues/1252), [#4608](https://github.com/duanyytop/agents-radar/issues/4608)) come from the same bot, so they aren't independent sources, and some numbers appear in only one.

## To check next week

Junie CLI MCP approval, OpenAI mcpfs, AWS team-shared agents, and token theft via fake skills are left out because I couldn't read the originals. One thing to do this week. If your deny rules live only in session settings, check whether you can move them to managed settings.
