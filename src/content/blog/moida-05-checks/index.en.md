---
title: "Moida 5. To Work with AI for the Long Haul, Turn Rules into Checks, Not Documents"
description: "In a project where AI writes most of the code, moving the rules written in guideline files into hooks, pnpm check, server startup checks, and DB triggers. The interfaces, and the reasons behind them."
pubDate: 2026-12-06
tags: [moida, claude, ai-agent, testing]
draft: false
---

Most of Moida's commits were co-written with Claude. So how do you tell Claude "the rules of this project"? The first answer was documents. I wrote the principles and rules in `AGENTS.md` (Claude Code reads it as `CLAUDE.md`) and put a `CLAUDE.md` in every module.

Two months later, the documents looked like this.

![Size of the guideline documents AI reads](./doc-sizes.png)

## Why documents alone didn't work

**A document is only followed if it's read.** And the bigger it gets, the less it's read.

- `AGENTS.md`, read every time, is 29KB. The task module's `CLAUDE.md` is 124KB, hard to read in one go.
- Documents don't change along with the code. On December 5 I deleted the apps and community, yet `AGENTS.md` still describes those features as "done".
- Numbers copied by hand drift. The file-count limit for runner skills was copied by hand from the server code into the check, the values drifted apart, and the `moida-make` skill sat at 14 files, over the limit of 10 (found on November 29).

**The answer I chose:** move the rules into **checks**, one at a time. Documents remain the place to write down "why"; whether a rule "was followed" is up to code.

## Four points where rules catch

Checks fall into four groups by when they catch.

![Four points where rules catch](./four-gates.png)

The further left, the earlier it catches and the cheaper it is to fix. The right side is the last gate, for when everything before it missed.

## Interface 1: at the moment of writing — Claude Code hooks

Claude Code supports hooks that run commands before and after a tool is used. Two are set in the repository's `.claude/settings.json`.

```json
{
  "hooks": {
    "PreToolUse":  [{ "matcher": "Edit|Write", "hooks": [{ "type": "command",
      "command": "node \"$CLAUDE_PROJECT_DIR/.claude/hooks/guard-migrations.mjs\"" }] }],
    "PostToolUse": [{ "matcher": "Edit|Write", "hooks": [{ "type": "command",
      "command": "node \"$CLAUDE_PROJECT_DIR/.claude/hooks/format.mjs\"" }] }]
  }
}
```

The first one **blocks edits to migration files that are already committed** (trimmed).

```js
const rel = relative(root, input.tool_input?.file_path);
if (!rel.startsWith('db/migrations/')) process.exit(0);
const committed = spawnSync('git', ['cat-file', '-e', `HEAD:${rel}`]).status === 0;
if (committed) {
  process.stderr.write(`${rel} is an already-committed migration and can't be edited. ` +
    'Create a new migration with `pnpm db:new <name>` instead.\n');
  process.exit(2); // exiting with 2 makes Claude Code block the edit and show this text to the AI
}
```

A database may already have the migration applied, so changes have to go into a new migration. The documents say so too, but the hook blocks the edit at the moment it happens, whether or not the document was read. And the blocking message says **what to do instead** (`pnpm db:new`), so the AI can go straight down the right path from where it was stopped.

The second one formats the edited file with Biome right away. Formatting is less a rule than a way to remove things to argue about in review.

## Interface 2: before finishing — pnpm check

The command table in `AGENTS.md` says `pnpm check` "must pass before finishing any work". Here's what it runs.

```json
"check": "pnpm lint && pnpm typecheck && pnpm boundaries && pnpm structure && pnpm deadcode"
```

| Check | What it looks at (partial) |
|---|---|
| `lint` · `typecheck` | Biome, TypeScript |
| `boundaries` (module boundaries) | Other modules are imported only through `index.ts` · a module depends only on modules listed in the map (`modules.json`) · external libraries only inside `platform/base` · SQL only touches the module's own schema |
| `structure` | File names are `.api` · `.input` · `.view` · every REST entry point has an API test of the same name next to it · console menus and screens match one to one · the web never hand-writes response types |
| `rules` | The web imports server code only with `import type` · 300 lines per file · text the AI reads (tool descriptions, prompts) lives in files, not code |
| `skills` (skills and guidelines) | Skill front matter · length · broken doc links · secret-shaped strings · outdated terms ("team member", "team lead") · whether commands listed in `AGENTS.md` actually exist |
| `deadcode` | knip: files and exports nobody uses |

Some of these came from places where the documents had actually been wrong.

- After the skill file-count limit drifted (November 29), the skill check no longer **copies the limit by hand**; it reads the value straight from the server code (`SkillFiles`).
- On November 23, events on the deployment server got stuck with "file not found". The worker container hadn't been given the file store. Now the structure check looks for that volume in the compose file.
- After teams were removed (November 21), the check fails if outdated terms like "team member" or "team lead" remain in runner skills or prompts. AI takes the words in its prompt at face value.

It also checks **whether commands written in the docs actually exist**. If `pnpm <name>` appears in the command table of `AGENTS.md`, `package.json` must have that script. This catches docs running ahead of or lagging behind the code in one place.

## Interface 3: the exception list only shrinks

When you add a new rule, existing code gets caught all at once. Does that mean you can't add the rule until everything's fixed? That's why there's an exception list (`scripts/ratchet.json`).

```json
{
  "handWrittenBusy": ["apps/web/app/_install/InstallWizard.tsx", "apps/web/app/admin/notices/PushBox.tsx"],
  "longFiles": { "apps/server/src/modules/vault/change/change-op.ts": 797, "...": 0 },
  "why": { "apps/web/app/admin/notices/PushBox.tsx": "reads browser state too, and its buttons do browser work before and after the API call" }
}
```

- A file not on the list that breaks a rule fails.
- A file on the list may exceed the limit **only up to the line count written there**. Any longer and it fails.
- `--update` only removes entries that have been fixed and records reduced line counts; **it never adds new entries.**
- Every remaining entry has its reason in `why`.

![The exception list only shrinks](./ratchet.png)

The web screens' "hand-written loading and busy state" went from 42 places to 5 when shared hooks (`useLiveValue`, `useAction`) were built on November 12, and today 2 files remain.

I didn't come up with this myself; it's borrowed from open source I studied. The shrink-only line-count exceptions come from the max-lines ratchet in ORCA and OpenClaw, enforcing common screen handling with a script comes from a check in Paperclip, and the skill and guideline check items were picked from agnix and rewritten.

## Interface 4: when the server starts, and at the moment of execution

The last two gates catch at run time, not outside the code.

- **Server startup check.** The description text for MCP tools lives not in code but in each module's description file (`<module>.tools.ko.json`). At startup the server checks that the tools and fields in the description file match the code, and **refuses to start if they don't.** If the AI changes a tool's input and forgets the description, the server stops before the tests even run.
- **The DB.** The version-table triggers and value-list (CHECK) constraints from [Part 3](/en/blog/moida-03-postgres/). Even an UPDATE that slipped past every check above fails here.

## What became of the documents

I didn't get rid of the documents. Their role changed.

| Kept in documents | Moved into checks |
|---|---|
| Why it was decided this way (decision log, alternatives not chosen) | Whether it was followed |
| A map for someone reading for the first time | File names, boundaries, length, links, outdated terms |
| Judgments that are hard to turn into checks (UI copy, design principles) | Numbers and lists (read straight from code) |

At the top of each check script, every check item has a comment pointing to its source document (which chapter of the object design doc, which day's decision). When something gets caught, you can find the "why" right there.

## The cost of this structure

- **Checks are code too.** There are four check scripts in the repository, and when a rule changes, its check has to change too.
- **The documents are still big.** Moving things into checks didn't shrink the documents by as much. The task module's 124KB and the outdated sentences left in `AGENTS.md` are still homework.
- **Some things can't be turned into checks.** A working order like "show the interface first and get approval" is still kept only through documents and conversation.

## Next post

The next post is **the story of building an AI team and then removing it**. I'll write about why team leads, team members, and reporting lines were replaced, within a week, by one lead and identical workers.
