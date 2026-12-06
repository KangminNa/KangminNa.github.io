---
title: "Moida 3. Why Postgres, Not git, Is the Source of Truth"
description: "Keeping sessions and posts in Postgres instead of md + git, with version tables that triggers make append-only. Compared with document DBs and Obsidian LiveSync."
pubDate: 2026-12-06
tags: [moida, postgres, architecture]
draft: false
---

The first thing Moida had to settle was "where do the collected sessions get stored?"

## What had to be stored

Three things come into Moida.

- **Session notes.** Claude Code and Codex on several computers summarize conversations and upload them over MCP. The same conversation gets uploaded again and again.
- **Wikis and links.** The runner's AI organizes sessions by topic into wikis and links them together.
- **Blog posts.** Drafts and published posts written from the sessions and wikis.

There were three requirements too: past versions must survive, private must be the default, and writes from several places at once must not break anything.

## There were two candidates

**1. md files + git.** This is the first thing that comes to mind when you build a dev blog. Static blogs like Hugo, Jekyll, and Astro keep posts as md files with a git repository as the source of truth. This blog does too. Since the original goal was "a blog", this was the starting point. git gives you version history and who-changed-what for free.

**2. The server's DB.** A server to receive sessions has to exist anyway, so put them in its DB.

| | md + git | DB |
|---|---|---|
| One save | Write file + commit + push | One transaction |
| Same session from two places at once | A conflict file is left behind | Lock the row and go one at a time |
| Private sessions | Split repositories or filter file by file | Filter in the query |
| Past versions, who changed what | git provides it | Has to be built |

![What happens in one session save](./save-compare.png)

The decision log, two days before the first commit (October 3), has a single line: "git needs a commit and push for every write, which is slow for instant response and frequent edits." For a blog where a person writes now and then, git is the right fit. Moida is written to by machines, often and concurrently.

## What a document DB is

A relational DB (Postgres, MySQL) splits data into tables and rows, links tables with foreign keys, and wraps changes across several tables in one transaction.

A document DB (CouchDB, MongoDB, Firestore) stores one JSON document as its unit. You don't have to define a schema up front, and related things go inside the document as a whole. The trade-off is that **the unit of atomic change is a single document**. Changing several documents together, or keeping relationships between documents intact, is mostly left to the application.

CouchDB has two more traits.

- **Every document has a revision (`_rev`).** When you update, you send the current `_rev` along; if it doesn't match, that's a conflict. Revisions are kept as a tree.
- **Replication is a built-in feature.** Two databases exchange changes until they match. It suits apps that write offline and reconcile later.

## How Obsidian LiveSync uses it

Self-hosted LiveSync, a community plugin for Obsidian, uses this structure. It syncs a vault across several devices through a server of your own. Based on its docs ([tech_info](https://github.com/vrtmrz/obsidian-livesync/blob/main/docs/tech_info.md), [datastructure](https://github.com/vrtmrz/obsidian-livesync/blob/main/docs/datastructure.md)):

```
[Device A: Obsidian]                        [My server]
 vault files ⇄ PouchDB (local) ── replicate ──▶ CouchDB ◀── replicate ── PouchDB ⇄ vault files [Device B]
```

- **Each device has a local DB (PouchDB)** that replicates both ways with CouchDB on the server. In LiveSync mode it keeps waiting for changes and exchanges them right away.
- **One file = one metadata document + several chunk documents.** The metadata document holds the path, times, size, and the list of chunk ids (`children`); the chunk documents (`leaf`) hold the content. Chunk ids are hashes derived from the content, so identical content shares the same chunk.
- **Conflicts:** when two devices edit the same file, CouchDB picks a winner by a fixed rule and keeps the others as conflicts. Non-overlapping edits are merged automatically with a 3-way merge against the common ancestor; overlapping ones are left for the user to choose.
- **Encryption:** end-to-end encryption with a passphrase, and paths are hidden behind hashes too. The server doesn't know the content; it only stores and relays.
- **History cleanup:** as chunks pile up, garbage collection and CouchDB compaction remove them. The docs say outright that this trades history for storage.

It's a very good design for the problem of **one owner editing the same files from several devices**.

## Why I didn't borrow it

Moida's problem had a different shape.

![A server that doesn't know the content vs one that does](./livesync-vs-moida.png)

| | LiveSync | Moida |
|---|---|---|
| Who writes | One owner's several devices | People, several AI tools, the runner's agents |
| DB on devices | A replica on every device | None. Everything is uploaded over MCP to one server |
| Server's role | Storage and relay that doesn't know the content | Reads the content, filters it, and makes decisions (visibility, people first, approvals) |
| Conflicts | Accept both, choose later | Lock the row at save time; fields a person edited win |
| History | Can be deleted to save space | Never deleted (triggers) |
| Atomic unit | One document | New version + pointer + work request + people-first check in one transaction |

The reason recorded in the table design doc is the same.

> Adding a revision, moving the pointer, leasing work, and the people-first check have to be bundled into one transaction, and there are many relational rules, so we use Postgres rather than a document DB.

The biggest difference is that the server **has to know the content**. LiveSync's server can hold nothing but ciphertext. Moida's server has to decide whether a session is public, whether a person edited this field, whether this agent may read this. That decision couldn't be left to replicas scattered across devices.

Another sticking point: CouchDB permissions are per database (`_security`), so "only this agent can read this document" can't be expressed inside a database. To do that you'd have to split databases per reader.

## Why Postgres, of all DBs

- **Korean search.** Most sessions are in Korean. The Postgres extension pg_bigm adds a two-character (bigram) index that makes `LIKE` search fast. The installation burden is handled by a Moida-specific DB image with the extension built in.
- **Triggers.** The database itself enforces "versions can't be edited", which you'll see below.
- **The queue lives in the same DB.** The job queue from [Part 2](/en/blog/moida-02-runner/) sits in the same Postgres using `FOR UPDATE SKIP LOCKED`. No separate message queue.
- **One schema per module.** One module is one schema (`vault`, `task`, …), and there are no foreign keys between schemas.

So Postgres became the source of truth and md became an export format. In exchange, the two things git gave for free, **past versions surviving** and **seeing who changed what**, had to be rebuilt in the DB. The rest of this post is those interfaces.

## Interface 1: version tables are append-only

Sessions and wikis are split into a "current state" table and a "versions" table. An edit appends a new row to the versions table, and the current-state table points at the latest version. Triggers block UPDATE and DELETE on the versions table (trimmed).

![Versions are append-only](./revisions.png)

```sql
CREATE FUNCTION platform.forbid_update_delete() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION '%.% is append-only (% not allowed)',
    TG_TABLE_SCHEMA, TG_TABLE_NAME, TG_OP;
END $$ LANGUAGE plpgsql;

CREATE TRIGGER session_revisions_append_only
  BEFORE DELETE OR UPDATE ON vault.session_revisions
  FOR EACH ROW EXECUTE FUNCTION platform.forbid_update_delete();
```

One version row looks like this.

```sql
CREATE TABLE vault.session_revisions (
  id               uuid,    -- UUIDv7: sorts in time order
  session_id       uuid,
  seq              integer, -- which version this is
  kind             text,    -- origin (uploaded) | human (edited by a person) | merge
  base_revision_id uuid,    -- which version was edited
  body_md          text,
  section_hashes   jsonb,   -- a hash per field: which fields changed
  content_hash     text,    -- identical content isn't appended
  redactions       jsonb,   -- kinds of sensitive data that were removed
  actor_type       text,    -- user | device | ai | system
  created_at       timestamptz
);
```

**Why a trigger and not application code?** If "versions are never edited" is enforced by code review, sooner or later someone (usually an AI) writes a convenient UPDATE, and the tests don't catch it. With a trigger, that line fails the moment it runs. Every append-only table (session and wiki versions, session transcripts, job logs, source logs, verdict logs) gets the same trigger.

**One rule this decision created.** Since versions can't be edited, a secret that gets in once can never be removed. So sensitive data is scrubbed **before the first save**. The uploading skill scrubs once, the server scrubs again with the same patterns right before saving, and only the kinds removed are recorded in `redactions`.

## Interface 2: AI changes come as change sets, and fields a person edited aren't overwritten

When an AI organizes sessions into a wiki or changes links, it doesn't edit tables directly; it submits a **change set** (MCP `submit_changes`). The server judges each change in the set in one place (`ReviewPolicy`).

![AI changes come as sets, judged in one place](./change-review.png)

| Verdict | When |
|---|---|
| Merge right away | A change the rules allow |
| Review | It touches a field a person edited (`pinned`), or the version the AI saw differs from the current one |
| Reject | A change the rules block |

```ts
// One rule = one ReviewRule subclass
class HumanOwnedRule extends ReviewRule {
  // Fields and links a person edited are never overwritten by AI.
  // Even if an admin changes the settings, this never gets looser than review
}
```

If the AI edited based on an old version, the call isn't failed; it goes to review. The late arrival becomes a **proposal**. If it were failed and sent back, the AI would re-read and try to overwrite again, and what the person edited would be lost.

Reverting isn't deletion either; it's **a new change set**. Using the before-values the set recorded (`before`), one more opposite set (kind = revert) is written. If the target has changed again in the meantime, it's blocked with a 409.

## Interface 3: when the same save arrives twice

Runners and AI tools resend the same save when a response is slow. The same conversation is sometimes uploaded from several windows at once.

- Saves of the same conversation **lock the conversation's slot** and are handled one at a time (`lockBySource`).
- The reply is one of three: `saved`, `unchanged` (same `content_hash`), or `duplicate` (same `request_id`).

Where git would have left a conflict file, there's now one lock and one hash.

## Where did md go?

md didn't disappear; it became **an export format**. `api/archive.zip` exports sessions, wikis, and transcripts as a bundle of md files, and `pnpm run restore` brings that zip back into an empty Moida. The default is a preview; it only goes in with `--apply`.

## The cost of this structure

- **It only grows.** Upload the same session ten times and you get as many versions as the content changed. Identical content is skipped by hash, but the space keeps growing.
- **Exceptions appear.** When a community member left, their personal data had to be deleted by law (November 19). When posts and wikis were unlinked (December 1), that was also deleted without a record. Every exception is written into the principles with a date and a reason.
- **You have to be able to read a DB.** A file you just open in an editor; here you need the console or an export to read anything.

Still, having the DB and a single judging point enforce "past versions survive" and "AI doesn't overwrite what a person edited", instead of human vigilance, was one of the best decisions in a project where AI writes most of the code.

## Next post

The next post is **how AI reads this DB**. Once the DB sits on one server, a question remains: "so can any AI attached to the server read anything?" I'll cover the order of a read through `/mcp`, and the safeguards that keep agents from reading whatever they like.
