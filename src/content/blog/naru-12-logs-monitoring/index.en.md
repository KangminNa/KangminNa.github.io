---
title: "Naru 12. Keeping Docker Logs from Filling the Disk: Log Size Limits, Retention, and Resource Monitoring"
description: "How I designed it: protect the disk with Docker log max-size, keep logs from removed containers, alert only when things get worse or recover, and record CPU and memory so the server draws the graphs."
pubDate: 2026-11-25
tags: [naru, monitoring, logging, docker]
---

Left alone, Docker logs pile up with no size limit, and they disappear along with the container when you remove it. Naru now caps each container's logs at 30MB, saves the logs right before removing a container, and records CPU and memory to show them as graphs. The "app that dies as soon as it starts," which surfaced the same day, used to make Naru wait 60 seconds and then give a misleading hint. I fixed it so it's judged a failure in 4 seconds, build included.

Once deployments were stable, the next question was "Is the server okay right now?" The watcher I built in [post 5](/en/blog/naru-05-watch/) told me when an app died, but there were questions it couldn't answer on its own.

- How far are the logs piling up?
- What errors were happening before yesterday's deploy?
- Was the slowdown at dawn caused by memory?

Six decisions answer those questions, and the story of that app comes at the end.

## What I decided not to do first: editing the firewall from the UI

When you talk about logs and monitoring, you naturally start wanting to touch the firewall too. But from the start I decided **not to edit the server firewall (iptables) directly from the UI**. There were three reasons.

- One bad rule can block SSH and lock you out of the server.
- It gets tangled with the cloud's default rules and the rules Docker creates.
- The cloud firewall lives outside the server anyway.

A feature that can lock down the server with one button in the UI was more scary than convenient.

## Decision 1. Logs pile up within a fixed size

Docker's default log driver (`json-file`) keeps writing **with no size limit**. One long-running app can fill the whole disk. This was something I was actually worried about on my own server too.

So Naru puts a limit on every container it creates.

```json
"LogConfig": { "Type": "json-file", "Config": { "max-size": "10m", "max-file": "3" } }
```

```
Logs for one container = up to 10MB × 3 files = 30MB
Web server request log = 50MB × 10 files, 14 days
```

It's not just the app containers. I put the same limit in the compose files for Naru itself and the web server container. It wouldn't be right to limit everyone else while leaving myself unlimited.

## Decision 2. Save the logs right before removing a container

When Naru deploys, it starts a new container and removes the old one. The problem was that removing a container **removes its logs too**. There was no way to see "errors are happening after the deploy, but what was it like before?"

So I made it save the logs **right before** removing the old container.

```go
// Keeps the app output of removed containers per service and deployment (compressed files). Up to the latest 10 and 30 days per service.
type LogArchive interface {
	Keep(s model.ServiceName, d model.DeploymentID, lines []model.LogLine) error
	List(s model.ServiceName) ([]model.LogArchiveEntry, error)  // newest first
	Read(s model.ServiceName, d model.DeploymentID) ([]model.LogLine, error)
	RemoveAll(s model.ServiceName) error
}
```

```
New container responds
  → lines = latest 5,000 lines of the old container
  → LogArchive.Keep(service, old deployment number, lines)   → logs/<service>/<deployment number>.jsonl.gz
  → remove the old container
When the service is removed → LogArchive.RemoveAll(service)
```

In the logs tab you can pick a past deployment, search it by text, and download it as `.txt`.

There are things I left out, too. I didn't add a "time range" picker to the logs tab. The current container and the request log only read the latest lines anyway, so pretending you can pick a range would be a lie. Containers carried over from the old v1 don't have a deployment number in their names, so they aren't archived.

## Decision 3. Alert only when things get worse or recover

When disk space runs low, I need to be told. But I learned something in post 5. If an alert keeps ringing while the state stays the same, people turn alerts off.

```
Free space > 20%       OK
Free space ≤ 20%       Warning
Free space ≤ 10%       Critical

Alert only when the level changes:
    OK → Warning          alert
    Warning → Critical    alert
    Critical → Warning    (quiet)
    Warning → OK          "It's back" alert
If it was already low when Naru starts → no alert, just shown in the UI
```

CPU and memory needed more care. A brief spike shouldn't trigger an alert, so I set separately **how long** it has to stay high before alerting, and **how far down** it has to come before it counts as recovered.

| Alert | Fires | Recovers |
|---|---|---|
| Server memory | 90% or more for 5 minutes | Below 85% |
| Server CPU | 90% or more for 10 minutes | Below 80% |

I made the firing line and the recovery line different because if the value wobbles around 90%, the alert would keep turning on and off.

When Docker restarts an app, Naru also sends a "restarted" alert. A crash from running out of memory shows up this way too. This one is sent at most once an hour per service.

## Decision 4. Recent data in detail, old data roughly

Every minute, Naru records the server's CPU, memory, disk, the amount the web server received and sent, and CPU and memory per service. But there's no need to keep 1-minute values for 30 days.

```go
// Records server and service resource usage. 1-minute values for 2 days, then 1-hour values (average and max) for 30 days.
type MetricStore interface {
	Add(ctx, at time.Time, points map[model.ServiceID]model.MetricPoint) error // service 0 is the server
	Range(ctx, from, to time.Time) (map[model.ServiceID][]model.MetricPoint, error)
	Compact(ctx, now time.Time) error // turns 1-minute values older than 2 days into 1-hour values, deletes anything older than 30 days
}
```

```
0 – 2 days       1-minute values as is
2 – 30 days      1-hour values (average + max)
After 30 days    deleted
```

If you keep only the average when grouping into hours, momentary spikes get buried. So I keep **the max as well**. You need to be able to see "the average was fine, but it hit 100% once."

## Decision 5. The server draws the graphs

The Naru UI has no JavaScript. So the graphs are drawn **by the server as SVG**, with no chart library. It just turns the values into point coordinates for a `<polyline>` and puts them in the template.

```go
// Turns graph values into points for an SVG polyline (viewBox 0 0 w h, top is 0).
y := float64(h) - min(v/c.Top, 1)*float64(h-2) - 1
fmt.Fprintf(&b, "%.1f,%.1f", x, y)
```

You can pick 1 hour, 24 hours, 7 days, or 30 days. Below the graph you get the events from that period, a small graph per service, and the restart count.

## Decision 6. Record who did what

I built the admin log at this point too.

```go
// Records what admins did and what Naru saw (stops, deploys, disk …). 90 days. Holds no secret values.
type AuditLog interface {
	Record(ctx, e model.AuditEntry) error
	Recent(ctx, since time.Time, n int) ([]model.AuditEntry, error)
	Prune(ctx, before time.Time) error
}
```

It keeps what Naru saw (stops, deploy success and failure, disk, resources, restarts) and what admins did (login success and failure, creating, configuring, deploying, rolling back, and removing services) for 90 days.

Admin actions are recorded in one place in the UI code, and only when a request that changes something succeeds. If you put logging code in every screen, someday you'll miss one. And it records **only what was done**, not the values that were changed (like environment variables). The log must not become a path for secrets to leak.

## Checking: the logs stayed and the alert came only once

I checked it by putting the production setup as is into a lab running Docker inside Docker.

- Log limits are applied to all three: Naru, the web server, and the app container
- The second deploy saves the logs as a permission-600 file while removing the old container, and in the logs tab I can pick "#1 archived" to view, search, and download it
- I ran an app that deliberately uses memory endlessly until it dies, for 5 minutes. A value was recorded every minute, "restarted" showed up, the alert came only the first time, and the count kept going up

I'll also write down what I couldn't confirm. When the whole server ran out of memory and the app died, Docker didn't mark it as "killed for lack of memory (OOMKilled)." So in that case it just shows up as "restarted." The case where a container has a memory limit and dies by hitting that limit was only checked with test code.

## An app that dies as soon as it starts now fails in 4 seconds

The day I was working on this, a problem surfaced while I was deploying a real repository. It was a repository with several apps in one Dockerfile.

```dockerfile
FROM node AS base
...
FROM base AS web       # ← the one I want to run
...
FROM base AS egress    # ← the very last stage
...
```

Unless you say otherwise, Docker builds **the very last stage**. The app in that stage was missing a file that compose used to attach, so it died as soon as it started.

What came next was worse.

```
Before:
    start new container → dies → Docker restarts it right away → dies → …
    Naru: "Is it responding?" waits 60 seconds (can't see the stopped container)
    → timeout → "Check whether it listens on a different port"   ← misleading hint
```

Docker was restarting it so diligently that Naru never noticed the app was dying. So I fixed three things.

```
1. Build target field:  buildx build --target <stage name>
                        empty → last stage / name not in the Dockerfile → fail before building, with the list of stages
                        several stages but empty → deployment log says "Building the last stage" + the other stage names

2. Port detection:      look only at EXPOSE in the stage being built (and the stages it inherits from)
                        (before, it collected EXPOSE from the whole file, so with several stages it couldn't tell the port)

3. Waiting for a response:
    loop:
        if it responds:              success
        if restart count went up:    fail immediately "The app dies as soon as it starts"
        if timed out:                fail
```

When I tested with a repository shaped the same way, it marked the dying app as failed **in 4 seconds**, including the build (60 seconds before). The app that was already running stayed as it was. With the target set to `web`, it built only that stage and responded on port 3000. With a typo (`wbe`), it failed with the list of stages before even building.

## Next post

The root of the build target problem was really **a repository where several apps run together**. Repositories like that are usually started with a compose file. The next post is about adding a way to deploy a whole compose file, and about a bug in the process that **almost wiped out** data written by containers.
