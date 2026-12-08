---
title: "Naru 7. Why I Rewrote My Node.js Tool in Go"
description: "Eleven pain points collected over two months of running it and their common cause, why I chose Go, and how the new version takes over services that are already running. A record of rewriting a Node.js tool in Go."
pubDate: 2026-10-08
tags: [naru, go, ux]
---

Over two months of running Shelf on the production server, I collected eleven pain points, and several of them came from the same root: apps and proxy hosts were splitting the domains between them. So I merged the two into a single unit called a **service** and rewrote the backend from Node.js in Go. On the night I renamed it Naru, I shipped v2, and while I redeployed twice in a row through a webhook, all 1,687 requests I sent came back 200.

In the [last post](/en/blog/naru-06-caddy/) I said I'd decided to switch the web server engine to Caddy. That same day, another design doc appeared. Its title was "Shelf v2 — Feature cleanup and UI redesign." What started as just swapping the engine grew into a plan to do three things at once.

1. Rewrite the backend in Go.
2. Switch the web server engine to Caddy.
3. Reorganize the features and redesign the UI and flows.

To the question of why do it all at once, I answered in the doc like this.

> I'm redrawing the UI in Go anyway. If I port the old UI as is and then fix it again, I do the work twice.

## I ran into eleven pain points in two months

This time I decided to start not from "it would be nice if" but from **things that actually happened**. When I gathered what I'd run into while using Shelf on the production server for two months, there were eleven. Here are a few.

| What happened | Why |
|---|---|
| Registered an app and got a 502. The container was fine but listening on a different port | It knows both the app config and the proxy, but never checks them against each other |
| Shelf deployed itself as an app | It doesn't check the repository URL |
| Forgot the password twice and had to SSH in each time | There's no password change in the UI |
| To get HTTPS, enter the domain in Apps, then issue separately under Proxy → SSL | One task is scattered across several screens |
| The domain is set in both Apps and Proxy | The same thing is managed in two places |
| The "Open" button opens `http://localhost:port` | Links aren't built from the real address |
| 12 input fields on the new app screen | Common and rare fields weren't separated |

The rest: the Docker connection dropped while the UI looked perfectly fine, useless system info, no way to check whether a webhook had arrived, and a UI mixing English labels with Korean descriptions.

Looking at the finished table, I was a bit embarrassed. I started [post 1](/en/blog/naru-01-why/) by talking about NPM's annoyances, and what I'd built was bothering people in a similar way.

## In the end, there was one root

Several of the eleven came from the same root: **two owners, apps (Apps) and proxy hosts (Proxy), were splitting the domains between them.** I'd modeled it on NPM's proxy screen and then stacked deployment on top, so it naturally ended up split in two.

So in v2 I merged them into one unit. Its name is **service**. A service is "something that comes in through a domain," and there are four kinds.

| Kind | Meaning |
|---|---|
| Repository | Build a Git repository and run it |
| Image | Pull a Docker image and run it |
| External | Just forward to something already running |
| Static site | The web server serves the files directly (new) |

Whatever the kind, a service has the same four parts. Where it comes from (source), where it comes in (domain · HTTPS), how it's served (web server settings), and how it's watched (status · logs · alerts). The service is now the only place where domains are set.

Adding a service went from 12 fields to three steps. What (kind) → From where (repository or image) → To where (domain). The port is filled in automatically from the image's `EXPOSE`, and the domain is checked, the moment you type it, for whether it points to this server. Rarely used fields are folded under "Advanced."

## Seven rules for building the UI

I pulled principles out of the eleven pain points. For each one, I also noted which incident it came from.

- **Problems show up first.** The top of the home screen is "things that need attention."
- **Finish in one place.** Anything about a service happens inside that service's screen.
- **When something fails, say the cause and the fix.** Not "502" but "The app is listening on port 81."
- **Block dangerous things up front.** Overlapping the admin domain, deploying itself, port conflicts.
- **Defaults should be enough.**
- **You shouldn't have to log into the server.** Password change, logs, and diagnostics in the UI.
- **Links use the real address.**

And I wrote that this is what sets it apart from NPM: **diagnostics that are possible because it knows both the app config and the proxy.** The app listens on 3000 but the proxy sends to 8080, the domain points to a different server, the webhook isn't coming in. A tool that only knows the proxy can't tell you these things.

## Go does almost everything with its standard library

Here's how I picked the tech.

| What | Choice | Why |
|---|---|---|
| HTTP · routing | Standard `net/http` | Path routing is in the standard library since Go 1.22 |
| UI | `html/template` | Escapes output automatically |
| DB | SQLite, pure Go driver | Builds for both amd64 and arm64 without a C compiler |
| Docker | Engine API directly over the socket | The official SDK pulls in too much |
| Build | `golang` image inside Docker | No need to install Go on my machine |

You might remember that in [post 3](/en/blog/naru-03-structure/) I built my own element builder so I wouldn't forget to escape things. `html/template` does that at the language level. Keeping external libraries to a minimum and getting almost everything from the standard library was a big deal. In the end it's one image with one binary, so it's light to put on a server, too.

## Never touch the v1 DB, only read it and copy

Rebuilding didn't mean I could stop the production server. So I set one principle for data migration: **never touch the v1 DB.** v2 only reads the v1 DB and copies it into a new file, and if something goes wrong, I can just bring the v1 image back up.

So existing accounts would survive as is, I made Go verify the scrypt password hashes v1 used, exactly the same way. I also kept the container naming rule (`shelf-{name}`) so v2 could take over running apps without restarting them.

## I renamed Shelf to Naru

On October 8, right before I started writing code, I changed the name in the README first. There were three reasons.

- **The name didn't say what it does.** A shelf is where you put things, but this tool is a web server that takes requests, sends them to services, and deploys.
- **The same name existed in the same field.** Dart's web server library is called `shelf`, so search results got mixed up.
- **I was rebuilding it anyway.** New build, new name.

Naru means a ferry landing. The place where requests arrive and cross over to each service, and where new versions come in and dock. At the top of the README I also wrote down where it started: a Caddy version of Nginx Proxy Manager, plus deploy on push. The same idea I talked about in post 1.

That said, I decided to keep the names of the app containers (`shelf-*`) and network (`shelf-net`) that were already running, and take them over as is. I couldn't take everything down just to rename it. Anything newly created uses `naru`.

## That night I shipped everything from first run to zero-downtime deploys

The night I changed the name, I pushed three chunks at once.

**First-run wizard.** To install v1, you had to put the admin domain and email in `.env` ahead of time. v2, when first started, has you set them in the UI in order: account → admin UI address (including a DNS check) → HTTPS contact. The wizard opens with a token that's only printed in the server log. The idea is that only someone who can see the server log can create the admin. The image was 35MB and memory around 8MB. Quite a bit lighter than the Node days.

**Services and the Caddy connection.** When moving v1's apps and proxy hosts into services, I kept the app IDs as they were. That way the webhook URLs registered on GitHub don't change. The Caddy config is rendered from the DB as a whole, and the rules from the last post (always include the admin socket, split `:80` and `:443`, and so on) are nailed down with tests. Test config files are checked once more with the real Caddy's `caddy validate`.

**Add · deploy · webhook · rollback.** This is where I added zero-downtime swaps. The new container starts with the same network alias as the old one, and only after confirming its port responds does the old one come down.

```
Start new container (same alias) → Confirm port responds → Stop old container
                                    └ If no response, remove the new one and keep the old one
```

If the new version doesn't come up, the old version is still serving, so even a failed deployment doesn't take the site down. To check, I redeployed twice in a row with a signed webhook while sending requests the whole time. All 1,687 requests I sent came back 200.

## Next post

The next post is **An object for each job, relationships only through interfaces**. Before moving on to automatic HTTPS switching, I paused, wrote the design doc first, moved the code without changing behavior, and enforced those rules with tests. Also how post 3's "if the docs and code drift apart, the tests should break" was reborn in Go.
