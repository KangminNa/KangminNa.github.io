---
title: "Naru 9. Migrating a Live Production Server from v1 to v2: Shadow Testing and a 0.6-Second Outage"
description: "The rules I set before swapping a running production server to a new version, the differences that only showed up after running v2 as a shadow next to it, and the 0.6 seconds of downtime during the switch."
pubDate: 2026-10-10T18:00:00+09:00
tags: [naru, migration, docker]
---

I switched a server that was actually running from v1 (Shelf, Node) to v2 (Naru, Go). During the switch, HTTP was down for **0.6 seconds**, and HTTPS for 6.7 seconds while certificates were issued. Because I ran v2 as a shadow next to v1 first, I found and fixed two addresses that responded differently from v1 before switching.

Naru, rewritten in Go, already had automatic HTTPS, per-service web server config, and monitoring, logs, and diagnostics. But my services were actually running on that server. The v1 container held ports 80/443, and next to it were the app containers v1 had started. It felt like swapping the engine on a plane in flight.

## Decision 1. Write down what must not break, before changing anything

At the very top of the migration doc, I wrote four lines first.

```
1. Never write to the v1 data folder          → v2 only uses a copy
2. Never restart app containers               → v2 takes them over by the same name
3. Only one owner of 80/443 at a time         → to hand over: stop v1 → start v2
4. Delete only by name                        → no bulk deletes like prune
```

Number 1 was the most important. As long as the v1 data is intact, whatever happens, I can go back with one line: `docker start shelf`. You need a sure way back before you can move forward.

## Decision 2. The import has to say what it "left out"

When v2 starts for the first time, it reads v1's DB and moves it into its own DB. The v1 DB is opened **read-only**.

```go
// Migrate the v1 DB once, the first time only. The v1 DB is opened read-only.
func ImportV1(ctx context.Context, db *DB, dataDir string) (V1Report, error)

type V1Report struct {
	Users, Apps, External, Domains, History, Channels int
	AdminDomain string
	Skipped     []string // what couldn't be migrated, and why (no secret values)
}
```

The part I cared about here was `Skipped`. v1 had things v2 couldn't migrate. Disabled addresses, oddly shaped values, manually uploaded certificates, that kind of thing. If those get silently dropped, after the switch you end up with "Wait, where did this site go?" So I made it log every single one, with a reason.

```
for each v1 app / host:
    if can migrate:   to a v2 service (same app number → webhook URL doesn't change)
    else:             report.skip("what, and why")
log: "v1: not imported" × len(report.Skipped)
```

Keeping the app numbers as-is was for the same reason. The webhook URLs set up on GitHub look like `/hooks/{number}`, so if the number changed I'd have to re-register the webhook on every repository.

## Decision 3. Run it as a shadow alongside before switching

This was the biggest decision. **Before switching the production server, run v2 as a shadow next to v1.**

```
                   ┌─ v1 (real)    :80 / :443           ← keeps serving as usual
production server ─┤
                   └─ v2 (shadow)  loopback :18080 / :18443
                        · reads a copy of the v1 data
                        · uses only internal certs (no requests to a public CA)
                        · separate container names too (naru-rehearsal-*)
```

The shadow isn't visible from outside, so it has no effect on the services. In that state, I send the same request to both sides for each address and compare.

```
for each domain in v1:
    a = request(v1, domain)
    b = request(shadow, domain)
    if a.status != b.status or a.size != b.size:
        report(domain, a, b)
```

This way I can find out "what will be different after the switch?" **before** switching.

## First, I rehearsed it end to end on a fake production server

Before running the shadow on the production server, I rehearsed even that. I ran Docker inside Docker (DinD) to build a fake production server, and had the real v1 image hold 80/443. In the v1 DB I put an account, two apps, an external connection, a disabled address, a manually uploaded certificate, and even a notification address. Then I followed the migration doc exactly, start to finish.

```
survey (read only) → prepare (backup, build v2) → shadow compare → switch → roll back → switch again
```

Here's how it went.

- Shadow: 3 things it couldn't migrate came out with reasons, and every other address gave the same response as v1
- Switch: checked 60 times at 0.5-second intervals, 1 failure (under 1 second of downtime)
- Existing account could log in, and a webhook signed with the v1 secret got 200
- Rollback: 1 failure out of 40 in both directions
- App container start times unchanged from the beginning, nothing written by v2 in the v1 data folder

When I actually ran the survey on the production server, things were different again. For example, the server user wasn't in the `docker` group. That group is effectively root, so instead of adding the user to it, I changed every Docker command in the doc to use `sudo`.

## Two things the shadow found

When I ran the shadow on the production server, two addresses responded differently from v1. Both had the same cause. **The settings written in the v1 DB** and **what v1 was actually serving** didn't match.

**First, an app returning 502.** Apps created by early v1 had their port only in the old column (`port`), and the new column (`container_port`) was empty. v2 only read the new column, so it imported the port as 0. v1 had been quietly looking at the old column.

```sql
-- before
SELECT container_port FROM apps
-- after: if the new column is empty, look at the old one
SELECT coalesce(container_port, port) FROM apps
```

**Second, an address with no HTTPS.** Even when "use certificate" was off for an address, v1 served it over HTTPS if there was a certificate covering that name (remember the SNI story from [post 2](/en/blog/naru-02-proxy-https/)?). v2 looked only at the setting and imported it with HTTPS off.

```go
// before
https := h.ssl
// after: even if the setting is off, HTTPS if a cert covering this name (wildcards included) existed
https := h.ssl || covered.cover(h.domain.String())
```

I fixed both so the import follows **"how v1 actually behaved"**, not "what the setting says." I kept that in the test name too: `TestImportMatchesWhatV1ActuallyServed`.

After the fix, I ran the shadow again and the HTTPS responses matched for every address, down to the size. The only remaining difference was the status code when redirecting HTTP to HTTPS (v1 used 301, v2 uses 307), and I noted that in the doc as "OK to differ."

Without the shadow, users would have found these two before I did, after the switch.

## The switch: HTTP was down 0.6 seconds, HTTPS 6.7

All the prep was done, and the actual switch was three lines.

```
docker stop shelf          # stop v1 ← downtime starts here
copy v1 data → v2 data     # copy after stopping so the DB is consistent
docker compose up -d       # start v2
```

Order matters. If you copy the DB while v1 is running, you're copying a file that's being written to, so you always copy **after** stopping it.

| | |
|---|---|
| Until v2 held 80/443 | 1 second |
| Things not migrated | 0 (same as the shadow) |
| Issuing 3 Let's Encrypt certificates | 15 seconds |
| HTTP downtime | **0.6 seconds** |
| HTTPS downtime | 6.7 seconds (while getting certificates) |

The only ports open to the outside are 80/443, and the other port v1 had kept open was closed.

Right after that, I actually tried rolling back too. v2→v1 was down for 1.5 seconds, and v1→v2 again for 0.5 seconds, and the app container start times stayed the same as at the beginning. I only felt at ease once I'd confirmed rollback worked for real, not just on paper.

## The container left after a rollback is deleted by name too

While trying the rollback, I learned something I didn't know. Every time v1 starts, it registers its built-in landing site as an app and creates a `shelf-landing` container. v2 doesn't know about this app, so if you roll back and then come back to v2, you're left with an orphan container. So I added a step to the doc that deletes this container **by name**. I stuck to the "delete only by name" rule I set at the start here too.

## Next post

Around the time of the switch, Naru had two ways to install: with Docker, and directly with systemd. The production server moved over with Docker, and four days later I deleted the host install entirely. The next post is about **cutting the install methods down to one**.
