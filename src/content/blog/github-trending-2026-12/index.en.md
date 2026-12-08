---
title: "GitHub Weekly Trending 2026-12-08: 8 AI Agent Tools Out of 15 Weekly Trending Repos, and What Their READMEs Say"
description: "What 8 AI agent tools out of the 15 repos on GitHub's weekly trending list for Dec 8, 2026 do, including Orca and Infisical, based on their READMEs, plus the trends they share."
pubDate: 2026-12-08
tags: [github-trending, ai-agent, open-source, llm]
draft: false
---

I picked the 8 AI agent tools out of the 15 repositories on this week's GitHub weekly trending list. They include an IDE for running many agents at once, design docs and skills that agents read, a security platform that keeps secrets away from agents, and tools for running or modifying models locally.

The baseline is the [weekly trending page](https://github.com/trending?since=weekly) as I read it on 2026-12-08. Star counts and weekly gains come from that page, and the descriptions are summaries of each repository's README, which I read myself. I didn't write anything I couldn't read, and I left out language breakdowns because I couldn't confirm them.

The page listed 15 repositories that day. These 8 are not the top 8 by page rank. They are the ones I judged to be tools around AI agents, and the table sorts those 8 by weekly gain. I left out the other 7 (anthropics/formal-math, basalt, bitcoin, omlx, crossdesk, autoclip, cursor/plugins) because their topics differ.

The post goes in this order: a summary table, one section per repository, four shared trends, and the limits.

## Summary Table: Lots of Stars, One Direction

I picked the 8 AI-agent-related repositories out of the 15 on the trending list and sorted them by weekly gain, largest first. Stars is the total count, and Weekly is this week's gain.

| Repository | Stars | Weekly | License | In one line |
|---|---|---|---|---|
| [stablyai/orca](https://github.com/stablyai/orca) | 165,546 | +15,894 | MIT | Agent IDE that runs coding agents in parallel |
| [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) | 137,240 | +6,680 | MIT | DESIGN.md files describing brand design systems |
| [cathrynlavery/diagram-design](https://github.com/cathrynlavery/diagram-design) | 80,669 | +4,403 | MIT | Skill that draws 54 diagram types as HTML+SVG |
| [mvanhorn/last30days-skill](https://github.com/mvanhorn/last30days-skill) | 82,215 | +3,959 | MIT | Skill that researches a topic across many platforms |
| [p-e-w/heretic](https://github.com/p-e-w/heretic) | 46,353 | +2,245 | AGPL-3.0 | Tool that modifies language models without training |
| [andrewyng/openworker](https://github.com/andrewyng/openworker) | 22,036 | +2,146 | MIT | Desktop AI coworker app and agent SDK |
| [magnitudedev/magnitude](https://github.com/magnitudedev/magnitude) | 12,520 | +2,079 | Apache-2.0 | Inference engine that spreads models across GPU, RAM, and SSD |
| [Infisical/infisical](https://github.com/Infisical/infisical) | 33,300 | +1,977 | MIT (except ee directories) | Platform for secrets, certificates, access, and AI agent security |

## Repository by Repository

### Orca Is an IDE for Running Many Agents on One Screen

[Orca](https://github.com/stablyai/orca) is an agent IDE that runs a fleet of agent "bots" on your own Claude Code or Codex subscription. The README says any CLI agent that runs in a terminal also runs in Orca. It supports desktop (macOS, Windows, Linux), a mobile app, and a remote runtime.

The problem it tackles is the collisions and management overhead that come with running several agents at once. The main features:

- Parallel Worktrees: each task gets an isolated environment (a git worktree), so agents don't interfere with each other.
- Orchestrate Agents: hand a big task to one agent, and it splits the work, starts worker agents in their own workspaces, and collects the results.
- Orca Bots: ask a bot in Slack, Linear, or GitHub to fix a bug and get back a tested PR. A bot's soul and memory are plain Markdown files such as SOUL.md and MEMORY.md.
- Review AI Output: leave notes on exact lines of a diff and send them back to an agent.
- Run Anywhere: run on an SSH host or a cloud VM, so agents keep going when your laptop sleeps.

To use it, download the desktop app (`brew install --cask stablyai/orca/orca`) and attach the agents you already use.

### awesome-design-md Turns Design Systems into Documents Agents Read

[awesome-design-md](https://github.com/VoltAgent/awesome-design-md) collects `DESIGN.md` files, each an analysis of a well-known site's design system. The README describes DESIGN.md as a plain-text design system document that AI agents read to build consistent UI. It pairs with AGENTS.md, which says how to build the project, by saying how the project should look.

The problem is that UI made by agents ends up with a different feel every time. The main points:

- Each file has nine sections: atmosphere, color roles, typography, components, layout, depth, Do's and Don'ts, responsive behavior, and an agent prompt guide.
- Each site also has `preview.html` and `preview-dark.html`, so you can see the color and type rules.
- Sites are grouped into categories such as AI and LLM platforms, developer tools, fintech, and automotive.
- You can request a DESIGN.md for a site that isn't listed.

To use it, copy the DESIGN.md of a site you like into your project root and tell your agent to build a page that follows it. The README says these files are extracted from publicly visible CSS values and that the authors claim no ownership of any site's identity.

### last30days-skill Gathers What People Actually React To into a Brief

[last30days-skill](https://github.com/mvanhorn/last30days-skill) is an agent skill that searches one topic in parallel across Reddit, X, YouTube, TikTok, Hacker News, Polymarket, and more, then merges the results into one brief. Its concept is to score results by what people reacted to (upvotes, likes, views, prediction-market odds) instead of by what editors picked.

The problem it targets is that an agent's training data runs months behind what communities already know. The main features:

- Reddit, HN, Polymarket, and GitHub work without keys, and a setup wizard unlocks X, YouTube, and others on first run. X needs a token or a browser login, and some sources need their own keys and fees.
- It merges coverage of the same event from different platforms into one cluster.
- Given a company name, it reads patent filings and careers pages for hints of things not yet announced.
- Asked what's trending without a topic, a discovery mode returns 5 to 10 topics ranked by velocity.

To use it in Claude Code, install with `/plugin marketplace add mvanhorn/last30days-skill` and `/plugin install last30days`, then call `/last30days <topic>`. For Codex, Cursor, and others, install with `npx skills add mvanhorn/last30days-skill -g`. The README says that during scoring it can send your topic and snippets to a model provider found through keys in your environment, so read its Data handling section before use.

### diagram-design Draws Diagrams as a Single HTML+SVG File

[diagram-design](https://github.com/cathrynlavery/diagram-design) is a skill that has an agent draw a diagram as one self-contained HTML+SVG file. It covers 54 diagram types and promotes an editorial look and says "No shadows. No Mermaid slop."

The problem is that agent-drawn diagrams look clunky and clash with your brand. The main features:

- You ask in plain words, the agent picks a type, states its plan, and writes one `.html` file. A double-click opens it.
- Give it a site address and it pulls that site's colors and fonts so later diagrams match.
- Import commands redraw draw.io, Mermaid, Excalidraw, and PlantUML files in this style, and an export command saves a diagram as SVG or PNG.
- It installs on hosts that read Agent Skills, including Cursor, Claude Code, Codex, Copilot, and Gemini CLI.
- By default it loads fonts from Google Fonts, which is its only network request. With system fonts there are no requests.

To use it, install with `npx skills add cathrynlavery/diagram-design` (Claude Code can also use the plugin marketplace) and ask something like "make me an architecture diagram with a frontend, backend, database, and Redis."

### Heretic Edits a Model's Behavior Without Training, but It's Archived

[Heretic](https://github.com/p-e-w/heretic) is a Python tool that modifies language models without training. It steers behavior using contrasting example prompts and scorer functions, and by default it removes censorship (refusals). Other configuration files can reduce slop, sycophancy, humor, or response length.

The problem is that modifying a model is usually work only for those with large compute. The main points:

- The default modifier is Arbitrary-Rank Ablation (ARA), the classic one is directional ablation (abliteration), and parameters are tuned with Optuna.
- You can write your own scorer plugins, which score things like refusal rate and KL divergence.
- When uploading a processed model to Hugging Face, you can optionally include reproducibility information (a `reproduce` folder and `reproduce.json`), and `heretic --reproduce` rebuilds the model from it. The README says it can produce a byte-for-byte identical model when your environment is exactly identical to the original. Heretic checks the weight-file hashes against the manifest, and they may or may not match depending on how close your system is.
- The README says processing Qwen3-4B-Instruct-2507 with the default configuration takes about 30 to 40 minutes on an RTX 3090.

To use it, run `pip install -U heretic-llm` and then `heretic <model name>`. Two cautions. The top of the README says this repository has been archived, and the license is AGPL-3.0. Removing a model's censorship puts responsibility on how you use it, so check the terms first.

### OpenWorker Ships a Desktop App and an Agent SDK Together

[OpenWorker](https://github.com/andrewyng/openworker) ships two things. One is a desktop app you hand research, writing, code review, and work across several tools. The other is the Harness SDK, which puts the same agent loop inside your own app. The app is in open beta.

The problem it addresses is letting an agent do work while a person decides how far it may go. The main points:

- You choose a model from cloud keys (OpenAI, Anthropic, Gemini, and others) or a local model such as Ollama.
- A "hard floor" sends dangerous, irreversible operations to a human in every mode, and every tool call leaves an approval record.
- Commands can be confined with an NVIDIA OpenShell sandbox, the macOS sandbox, or a Windows local account.
- Mention @OpenWorker in Slack and the task runs on your desktop and the reply returns to the thread. Recurring tasks can be scheduled.

To use it, install the app, add a model key, set a working folder, and ask for something like a one-page brief from the meeting notes in it. The SDK comes from `npm install @openworkerai/harness-sdk`. The README notes that the Windows build isn't code-signed yet, so SmartScreen shows a warning.

### Magnitude Runs Large Models Locally by Tiering GPU, RAM, and SSD

[Magnitude](https://github.com/magnitudedev/magnitude) is an open source inference engine that spreads a model across GPU, RAM, and SSD so it runs on ordinary Macs and PCs. It works on Apple Silicon, NVIDIA, AMD, Intel GPUs, or a CPU alone.

The problem is that large open models don't fit in GPU memory. The README's explanation goes like this. Today's big models are sparse MoEs split into hundreds of experts, and only about 5% activate per token. So VRAM holds the shared layers and the most used experts, RAM holds the next tier of frequently used experts, SSD holds the rest, and the engine prefetches the experts it expects to need.

- It tunes kernels automatically for your model and chip, and pairs each model with a matching speculative decoding drafter.
- For several agents at once, it flexes KV memory up and down and shares prefix caches.
- Models are GGUF files from supported families, and it offers an OpenAI-compatible API.
- One click connects it to Pi, OpenCode, Hermes, Codex, Claude Code, and more.

To use it, run the installer, which profiles your machine and recommends models. On a server, install only the CLI with `curl -fsSL https://magnitude.dev/install.sh | sh`. The README says SSD streaming is read-only and causes no flash wear, but I didn't measure its speed claims in this post.

### Infisical Adds Agent Access Control to Secrets Management

[Infisical](https://github.com/Infisical/infisical) is an open source security infrastructure platform for secrets, certificates, keys, privileged access, and AI agent access. It's MIT licensed, except the `ee` directories, which hold paid features that need a separate license.

The problem is secrets and certificates scattered across environments, and the risk of handing agents real credentials. The main features:

- Secrets Management: per-environment secrets, versioning, rotation, ephemeral dynamic secrets, and Kubernetes integration.
- Secret Scanning: scans full repository history, and `infisical scan install --pre-commit-hook` blocks commits that contain secrets.
- Certificates, KMS, PAM: certificate issuance and renewal, key management, and privileged access with session recording.
- Agent Vault: an agent's requests go through a proxy that attaches the real credential at the network boundary, so a prompt-injected agent has no secret to leak.

To use it, sign up for Infisical Cloud or self-host by cloning the repository, copying `.env.example` to `.env`, and running `docker compose -f docker-compose.prod.yml up`. An Access Bundle groups the services an agent can call, and time-limited sessions scoped to one bundle are issued through the CLI or API. An encrypted record of every request an agent makes is kept in your own Amazon S3 bucket.

## Four Shared Trends

**Running agents in parallel.** Orca isolates agents with worktrees and runs them side by side, and OpenWorker sets how much it hands over through approvals and sandboxes. The bottleneck of using agents is moving from model quality to running many of them safely.

**Skills and documents for agents.** awesome-design-md, last30days-skill, and diagram-design raise output quality with files agents read (DESIGN.md, SKILL.md) without changing the model. All three install with one line or a file copy.

**Agent safety and secrets.** Infisical's Agent Vault solves it by never giving agents the credential at all. OpenWorker's hard floors and audit records point the same way. As agents multiply, where to cut off permissions and secrets becomes the center of the design.

**Local inference and model editing.** Magnitude lets ordinary PCs run large models, and Heretic changes the behavior of a model you've downloaded. Both tap the demand to use models in your own hands instead of depending on a hosted API.

## Limits: Trending Ranks by Star Growth, Not Quality

GitHub's weekly trending sorts by how fast stars grew. The table here re-sorts the 8 repositories I picked from those 15 by weekly gain, so its order differs from the page. Neither order reflects code quality, stability, or whether anyone reviewed security. This post also only summarizes READMEs, and I didn't install or run any of these tools. Figures in the READMEs (Heretic's processing time, Magnitude's speed claims) are the repositories' claims, not values I verified.

Some repositories, like Heretic, made this week's list but are already archived. If you plan to use one, look at recent commits, issue activity, and the license before the star count. For tools that get permissions over your agents, check first whether they have approval steps and a sandbox.
