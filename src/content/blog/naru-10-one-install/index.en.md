---
title: "Naru 10. Docker vs. systemd Installation: Why I Built Both and Cut Down to One"
description: "Why I supported both a Docker container install and a systemd install, then deleted one four days later. A design that keeps install-method differences in one place, and the gap that was left."
pubDate: 2026-10-14
tags: [naru, docker, systemd]
---

I expanded Naru to two install methods, then deleted one of them entirely four days later. I kept running it with Docker and deleted the host install, which installs it directly on the host and runs it with systemd. The deleted code was 613 lines. The host install had a gap where requests failed for up to 30 seconds whenever a container's IP changed, and closing it meant adding more code for a method production didn't even use.

I added it right before moving the production server to v2. Writing it and then deleting it taught me far more than never writing it would have.

## Why I added it: from inside a container, you can't see outside Docker

Naru runs as two containers together with the web server (Caddy). This setup had a limit. I wrote this in the design doc.

> When deployed with Docker, Naru can't see outside Docker (host processes, systemd), and Caddy is tied to the same network as the app containers. The host install doesn't have that restriction.

Someday I wanted to manage processes running outside Docker too. For that, Naru has to live directly on the host. So I added a **host install** that installs the same binary on the host.

## Decision 1. Only one place knows the install method

While supporting both methods with one binary, the rule I kept was **the rest of the code doesn't know which method it's running under**.

```
NARU_INSTALL = docker | host
        │
        ▼
      app  ← the only place that reads this value. Picks and plugs in the right implementation
        │
        ▼
 deploy · webserver · watch …  ← only see interfaces. Don't know the method
```

I also added the rule "only `app` reads environment variables" to the structure tests. Same approach as in [post 8](/en/blog/naru-08-objects/). If anyone calls `os.Getenv` in another package, the test breaks.

## Decision 2. The difference is just "where requests go"

When I actually looked into it, there was really only one place where the two methods differed. **Where** the web server sends requests to the app.

| | Docker | Host install |
|---|---|---|
| Caddy → app container | alias:port (same network) | container IP:port |
| Caddy → "this server" | `host.docker.internal` | `127.0.0.1` |
| Running | two compose containers | two systemd services |

In post 8 I had pulled out "where to send requests" for each kind into a `DestinationFinder` interface, and that paid off here. I just had to swap the implementation depending on the install method.

```
Docker:        Find(service) = "{alias}:{port}"           // same network, so by name
Host install:  Find(service) = "{container IP}:{port}"    // Caddy is outside the network, so by IP
```

In the host install, Caddy sits outside the container network, so it can't find apps by name. So I stored container IPs in the DB, and every time the web server config was redrawn, it read the current IP and overwrote it.

I checked it by mimicking a Linux host inside DinD and running dockerd, caddy, and naru as processes. All 6,154 requests sent during a redeploy got 200. But when I forced a container's IP to change, Naru took **26 seconds** to catch up.

## The remaining gap: up to 30 seconds when the IP changes

Those 26 seconds kept bothering me.

```
container restart → IP changes
   │
   │  ← requests in this window go to the old IP and fail (up to 30 seconds)
   ▼
next reconcile cycle → reads new IP → Caddy config updated
```

The Docker method sends by name, so this gap doesn't exist at all. Docker resolves the name to the new IP on its own. It was a problem only for the host install.

There was a way to fix it. Listen to Docker events and reconcile right away when a container changes. But that means even more code **just for the host install**.

## Decision 3. Delete the host install

At this point I looked at the situation again.

- The production server had moved over with the Docker method.
- "Managing processes outside Docker," the reason I built the host install, still hadn't been built.
- But the code and the 30-second gap created by the host install were still there.

Add more code for a method I don't even use in production, or get rid of that method. I decided to delete it. I left this in the design doc.

> Brought in for "managing processes outside Docker," but that feature was never built, and production moved to the Docker method.

Here's what I removed.

- The install-method environment variable and the per-method table
- The destination implementation that sends by IP (`ContainerIPDestination`)
- Recording container IPs, and the part that overwrote IPs when drawing the config
- The container-starting interface returning an IP
- The systemd units and install docs

One interface got lighter too. The side that starts containers no longer needed to return an IP. Since Naru is on the same network as the apps, I also changed the post-deploy response check and the monitoring to reach containers by name instead of IP.

I also thought about starting with an old config.

```
NARU_INSTALL=host    → says why ("the host install is gone") and stops
NARU_INSTALL=docker  → just accepted, for old compose files
(unset)              → Docker method
```

In case it's ever really needed later, I noted in the design doc which commit to bring it back from.

## Verification: the Docker method stayed the same, down to the character

Since this was a deletion, there was only one thing to verify. **Is the Docker method really unchanged?**

- The Caddy config drawn under the Docker method is identical to before the deletion, down to the character
- Starting with existing data, the DB change that drops the IP column ran without problems
- First deploy (response check by name) succeeded, all 1,686 HTTPS requests during a redeploy got 200, and monitoring said "all healthy"

## Same-day incident: I gave the dev compose its own project name

Right before deleting the host install, there was another incident the same day. The **development** `compose.yml` at the top of the repository got run on the production server, and it overwrote the production containers that used the same project name (`naru`). After recovering by hand, I cleanly separated the development setup from production.

```yaml
# ⚠ Not for the production server. Production is deploy/docker/compose.yml
name: naru-dev
```

```
Before:  run dev compose → project name naru     → treats production containers as "mine" and overwrites them
After:   run dev compose → project name naru-dev → same container names already exist → can't create, stops
```

I gave it a separate project name and changed the network to external. Now even if it's run on the server by mistake, it stops instead of overwriting. The data folder and network left over from the incident I deleted one by one, by name, as decided in [post 9](/en/blog/naru-09-switch/).

With the host install deleted and the development setup separated, there's now only one way to run Naru. `docker compose up` in `deploy/docker`. One way means one less thing to get confused about.

## Next post

Once I settled on Docker as the only install method, the next question came up. **How do I coexist with containers Naru didn't start?** The server had containers started by other means, not just Naru. The next post is about reaching containers on other networks, pasting in `.env` files, BuildKit, and taking over running containers.
