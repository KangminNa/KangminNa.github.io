---
title: "Naru 13. Docker Compose Deployment, a Bug That Wiped Container Data, and Changing a SQLite CHECK Constraint"
description: "A record of making whole compose files deployable, fixing a bug where swapping the working folder deleted container data, and rebuilding a table just to change one SQLite CHECK constraint."
pubDate: 2026-11-27T10:00:00+09:00
tags: [naru, docker-compose, sqlite, docker]
---

Two days after making Naru deploy whole compose files, I found a bug where data written by containers quietly disappeared on every deploy. Because the working folder was swapped out as a whole, recreated containers saw an empty folder, and containers left as they were kept writing to an already deleted folder without any error. This post is about adding compose deployment, and about fixing that bug by syncing the working folder in place.

At the end of the [last post](/en/blog/naru-12-logs-monitoring/) I said the root of the build target problem was **a repository where several apps run together**. Repositories like that usually start the web app, API, workers, and DB together from one compose file. Along the way, there's also the story of rebuilding a table just to change one SQLite CHECK constraint.

## Repositories where you can't just pick one app

Until then, Naru's repository services were "one Dockerfile, one container." You could pick one app with the build target and run it, but in a repository where several apps run together, a lot breaks when you pull just one out.

- Order between services (API after the DB is up)
- Volumes shared between services
- Jobs that run once and finish (like migrations)

Naru could have imitated each of these one by one. But that would be rebuilding compose. So I decided to make **the compose file itself the unit of deployment**.

## Decision 1. Leave compose to compose

I put the `docker compose` binary inside the Naru image, and Naru just calls it.

```go
// Handles one compose project with the docker compose binary inside the Naru image.
type ComposeRunner interface {
	Build(ctx, p model.ComposeProject, log io.Writer) error // compose build --pull
	Up(ctx, p model.ComposeProject, log io.Writer) error    // compose up -d --remove-orphans
	Switch(ctx, p model.ComposeProject, on bool) error      // compose start · stop
	Down(ctx, p model.ComposeProject) error                 // containers and networks only. Volumes are kept
}
```

The deploy flow looks like this.

```
push
 → sync code into the working folder, write .env (permission 600)
 → compose build --pull
 → compose up -d --remove-orphans
 → success when the service and port the domain points to respond (up to 5 minutes)
    if it restarts while waiting, fail right away      ← the fix from the last post, as is
 → remove the previous deployment's images by ID (no prune)
```

Rollback fetches that commit again, builds it, and runs `up`. Removing the service runs `Down`, but keeps the volumes.

The per-kind bundle of five handlers (`KindTools`) I made in [post 8](/en/blog/naru-08-objects/) came in handy here too. Compose went in as one more kind, and since it has several containers, it only needed one more thing for stopping, starting, and removing.

```go
// Stops, starts, and removes a service that runs as several containers, as a whole.
type ServiceRuntime interface {
	TurnOff(ctx, s model.Service) error
	TurnOn(ctx, s model.Service) error
	Remove(ctx, s model.Service) error // containers, networks, working folder. Data volumes are kept
}
```

`KindTools` got a `Runtime` slot, and when it's empty, the service is handled as a single container like before. The deploy code still doesn't know about kinds.

## Decision 2. Domains point to a service and port

Since a compose file has several services, I made you write down, for each domain, **which port of which service** to send traffic to.

```
example.com      → web:3000
api.example.com  → server:8080
```

The web server sends traffic to the container name compose gives (`<project>-<service>-1`). When only the target changes, there's no redeploy; just the web server follows.

```go
// Changes the target a domain points to (a Compose service and port). No redeploy; only the web server follows.
type TargetEditor interface {
	SetTarget(ctx, id model.ServiceID, d model.DomainID, t model.DomainTarget) error
}
```

The project name defaults to `naru-<service>`, but you can change it. To take over a compose project that was already running on the server, you have to enter that exact name. Named volumes are tied to the project name, so if the name changes, it starts fresh with empty volumes.

## Decision 3. Expose only the domain targets

Containers started by compose live only on their own project network. Naru and the web server need to reach them somehow, but if you connect everything, even the DB becomes reachable from outside.

```
On every up:
    for each domain target container:
        attach it to Naru's app network       ← so the web server and health check can reach it by name
    everything else (DB, workers …) stays only on the project network

If only the target changed, without a deploy:
    the new target is still only on the project network
    → this time, the other way around: the web server joins that project network
```

## Decision 4. The working folder uses the same path as the server

Docker resolves relative paths in a compose file (like `./uploads`) **on the server**. But compose runs inside the Naru container. If the path seen inside the Naru container differs from the path on the server, Docker mounts the wrong folder.

So I made the working folder mounted so it shows up at **the same path** on the server and in the Naru container (`NARU_HOST_DATA`). Without this setting, the Compose kind blocks you with "Configuration needed." I figured being blocked from the start is better than quietly running on the wrong path.

## To change a CHECK, turn off foreign keys and rebuild the table

To add `compose` as a kind, I had to change the DB too. The `kind` column in the `services` table had a CHECK on it from the start.

```sql
kind TEXT NOT NULL CHECK (kind IN ('repo', 'image', 'static', 'external'))
```

SQLite can't modify an existing CHECK. The only way is to create a new table, copy the data over, drop the old table, and rename.

But there was a trap here. The domain, deployment history, and web server config tables point to `services` with foreign keys, with `ON DELETE CASCADE`. If you run `DROP TABLE services` with foreign keys on, **the rows in the child tables get deleted too.** Trying to add one kind would wipe out the domains of every service.

So I added a marker to migration files saying "this file rebuilds a table," and when the marker is there, it runs in the order SQLite recommends.

```go
// Turn off foreign keys on a single connection (it can't be changed inside a transaction)
conn.ExecContext(ctx, `PRAGMA foreign_keys = OFF`)
defer conn.ExecContext(ctx, `PRAGMA foreign_keys = ON`)

tx, _ := conn.BeginTx(ctx, nil)
tx.Exec(body) // create new table → copy → drop old table → rename

// Commit only if no foreign keys are broken
rows, _ := tx.Query(`PRAGMA foreign_key_check`)
if rows.Next() { tx.Rollback() }
```

Service IDs are carried over as they are too. As I said in [post 9](/en/blog/naru-09-switch/), the webhook URL is that ID.

## Checking: a repository with five services deployed in 12 seconds

I put the production setup into a lab running Docker inside Docker, and checked it with a repository that has five services: db, migrate, server, web, and worker. The repository has four build targets, `depends_on: service_completed_successfully`, a relative-path volume `./uploads`, and `env_file: .env`.

- Create the domain as `web:3000` → success in 12 seconds. migrate finished (`Exited (0)`), the rest are running. Only web is attached to the app network, and server can't be reached by name
- One more commit → success, one previous image removed by ID. Rollback → rebuilt from that commit
- Change the target to `server:8080` without a deploy → the web server joins the project network and server responds
- A commit with a broken compose file → `docker compose build failed` and the yaml error line. What was running stays as it was
- Remove → 0 containers, named volumes remain

So far so good.

## Two days later: swapping the working folder made data disappear

At first, on every deploy I **fetched the code into a new folder and swapped out the whole working folder.** It looks like a clean approach. You never end up in a half-changed state.

But it's a different story when the compose file has a volume like this.

```yaml
volumes:
  - ./docker-data:/var/mail
```

The container writes data into `docker-data` inside the working folder. When the next deploy swaps the working folder, this happens.

```
Deploy 1   working folder A ── docker-data/  ← the container writes here
Deploy 2   swapped for folder B, which has only the freshly fetched code; A is deleted
           ├─ container that was recreated          → sees an empty docker-data. The data is gone
           └─ container left alone because unchanged → keeps writing to A's deleted folder. Quietly lost
```

The second one was especially scary. A bind mount holds on to **the folder as it was at mount time**, not the path. If compose decides "nothing changed for this container" and leaves it alone, that container keeps writing to a folder that's already been deleted. With no errors. If I had set up a mail server this way, none of the received mail would have been kept.

## Decision 5. Sync in place instead of swapping

The working folder is no longer swapped. Fetching the code into a new folder is the same, but after that it **syncs into the working folder in place.**

```go
// The working folder of a Compose project. One per service, kept between deploys.
// It must show up at the same path on the server and in the Naru container.
type ProjectFolders interface {
	Fresh(s model.ServiceName) (string, error)                                             // empty folder to fetch code into
	Promote(s model.ServiceName, fresh string, env []byte, c model.Commit) (string, error) // syncs into the working folder in place
	Commit(s model.ServiceName) string
	Dir(s model.ServiceName) string
	Remove(s model.ServiceName) error // removes only files that came from the repository. Data written by containers stays
}
```

Here's what `Promote` does.

```
Promote(fresh → working folder):
    for each repository file in fresh:
        already exists → open the same file (inode) and overwrite its contents
        doesn't exist  → create it
    files in the last list (.naru-files) but not in this one → delete
    anything else → leave untouched            ← data written by containers isn't in the list
    write this list to .naru-files
```

"Overwrite the same file" is what matters. If you create a new file and swap it in, a container that has only that one config file mounted keeps seeing the old file. Exactly the same problem as with the folder.

```go
// If the file already exists, write to the same file (inode) so the container that mounted it sees the new contents.
f, err := os.OpenFile(target, os.O_WRONLY|os.O_CREATE|os.O_TRUNC, perm)
```

I made the deleting side as cowardly as possible.

```
No list file (a folder made by an older Naru)                → delete nothing
A path in the list points outside the folder or via a link   → don't delete
A folder with contents sits where a repository file was      → don't delete, fail (it might be data)
Removing the service                                         → delete only files from the repository
                                                               if data remains, keep the folder too, and say so in the UI
```

There's something I gave up, too. The upside of swapping the whole thing: "no half-changed state." Now if it stops midway through syncing, it's left partly changed. I accepted that as something the next deploy can fix by syncing again. Half-changed code can be redeployed, but deleted data can't be brought back.

The tests check directly "is it really the same folder, the same file."

```go
if now, _ := os.Stat(filepath.Join(dir, "docker-data")); !os.SameFile(dataDir, now) {
	t.Fatal("a mounted data folder is the very same folder")
}
if now, _ := os.Stat(filepath.Join(dir, "conf/app.toml")); !os.SameFile(conf, now) {
	t.Fatal("a mounted file is rewritten in place")
}
```

## Decision 6. Ask compose what "ran once and finished"

The same day I changed one more judgment. A container that runs once and finishes, like migrate, should show as "finished," not "stopped," and it shouldn't run again when the group is started back up.

The first criterion that comes to mind is exit code 0. But a DB that exits cleanly when told to stop also returns 0. So I decided to look at the labels compose leaves behind.

```
Is this a run-once service?
    = does another service in the same group wait on it with depends_on: service_completed_successfully
      (compose writes this in the com.docker.compose.depends_on label)
```

I checked with an app made of redis, a run-once migrate, and web. When I stopped the group and started it again, everything except migrate started, and migrate's start time stayed the same.

## Bonus: stopping now waits as long as the caller allows

I found one more thing in the lab. Stop and restart were getting cut off by the default 10-second timeout on Docker calls. But the time Docker waits after telling a container to stop is also 10 seconds. So an app that ignores SIGTERM always showed up as "failed." On top of that, Docker was still stopping it in the background, and a start would slip in during that time and tangle up the state.

```
Before:  stop call ── 10s limit ──✕  (Docker still stopping in the background)
After:   stop call ── waits as long as the caller allows
             pressed in the UI:  60s / 120s
             during a deploy:    30 minutes
```

## Next post

The next post is the last in this series. It's about the **container screen** I built the same day, and the design of the whole admin UI, built without JavaScript.
