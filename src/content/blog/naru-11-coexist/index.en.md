---
title: "Naru 11. Connecting Existing Docker Containers to a Reverse Proxy and Taking Them Over"
description: "Having the web server go to Docker containers it didn't start and connect to them, plus .env files and build secrets, BuildKit builds, and a zero-downtime takeover that only happens after the new container responds."
pubDate: 2026-11-21
tags: [naru, docker, buildkit]
---

When I designed Naru, the server I had in mind was "a server where Naru starts every app," but the real server had bundles started by other compose projects and containers sitting alone on the default bridge. Some Dockerfiles built fine locally but failed only in Naru. Over a month I closed these gaps, and now Naru connects addresses to containers it didn't start and takes them over only after the new one responds.

In [post 1](/en/blog/naru-01-why/) I grumbled that NPM "doesn't know Docker," and now it was my turn. Naru only knew **the containers it had started itself**. One principle ran through all of it. **Don't touch other people's containers.**

There are six decisions. Decision 1 is about reaching containers on other networks, 2 to 4 are about `.env` and builds, and 5 and 6 are about looking at other people's containers and taking them over.

## Decision 1. Don't move other containers; the web server goes to them

If you put `containerName:port` in an external connection service, the web server (Caddy), which acts as the reverse proxy, has to be on the same network as that container to reach it. But a container from another compose project lives on that project's own network.

There were two options. Pull the other container onto Naru's network, or have the web server go to that network. The first one means touching someone else's container, so I picked the second.

```go
type NetworkJoiner interface {
	Join(ctx, network, container string) error   // leave as-is if already attached
	JoinAs(ctx, network, container string, aliases []string) error
	Leave(ctx, network, container string) error
}
```

```
Every time the web server config is reconciled:
    need = networks of the containers that external connection services point to
    for n in need - joined:   Join(n, caddy)
    for n in joined - need:   if I attached it in this run: Leave(n, caddy)
    never detach from the app network
```

When it can't attach, it doesn't fail silently; it reports through diagnostics.

```
Target is only on the default bridge / host network
    → suggest "docker network connect <app network> <name>"
Target is localhost:port (a port on this server)
    → probe it directly the same way the web server would (host.docker.internal)
    → if it's only open on 127.0.0.1, say so, and suggest this server's actual bridge IP
```

The bridge IP differs per server, so the diagnostic message uses the IP actually looked up instead of a hardcoded value. Testing in the lab, containers on other networks got 200, the default bridge and 127.0.0.1 ports got 502 with diagnostics, and even when the web server container was recreated, it reattached after about 10 seconds.

## Decision 2. Accept `.env` the way people actually write it

Starting with a small annoyance. The environment variable field only took `KEY=value`, and if you pasted in an `.env` file you already had, `export` and quotes ended up in the values as-is.

```go
// Turn text written in the UI (pasting a .env is fine) into the shape we store.
func ParseEnvVars(text string) (EnvVars, []EnvNote, error)

// One line that was fixed while saving. Holds no values.
type EnvNote struct {
	Line int
	Key  string
	Did  EnvFix
}
```

```
export API_URL="https://x"   # prod   →   API_URL=https://x       (fixed: export, quotes, comment)
KEY=a  / KEY=b                      →   KEY=b                   (note: same name, later one wins)
KEY="quote that never closes        →   rejected (line 3)       ← doesn't guess
```

It resolves what it can and tells you what it fixed; anything ambiguous it doesn't guess at, it rejects and tells you which line. Even when showing the "fixed" notice in the UI, it only passes the **kind of fix and the line number**, not names or values.

## Decision 3. A separate `.env` for build time only

The environment variable field holds values injected when the container **runs**. But some repositories need a `.env` at **build** time, like Next.js's `NEXT_PUBLIC_*`. `.env` usually isn't committed to git, so builds of those repositories failed in Naru.

So I gave repository services a separate ".env file" field.

```go
// The .env file to put in the build folder. Kept exactly as written. The app's dotenv does the parsing.
type EnvFile struct{ text string }
func ParseEnvFile(text string) (EnvFile, error)   // up to 64KB
```

```
clone → make the build bundle (tar)
           └ slip the .env in here (never written to disk)
      → build
deploy history only records the line count, like ".env 12 lines"
```

Unlike the environment variable field above, this one isn't parsed. dotenv rules differ slightly from app to app, so it goes in exactly as written and parsing is left to the app.

## Decision 4. Build with the same builder as local

There was one more problem: "it builds locally but fails only in Naru." The cause was the builder. Naru called the Docker API (`/build`) directly, and its default is the old classic builder. Local `docker build` uses BuildKit, so syntax like `RUN --mount=type=cache`, heredocs, and `COPY --link` only worked locally.

```go
type ImageBuilder interface {
	// target is the Dockerfile stage name (FROM … AS web). If empty, the last stage
	Build(ctx, buildFolder io.Reader, tag, target string, log io.Writer) (model.ImageID, error)
}
```

I decided to keep the interface and only swap the implementation, and there were three candidates.

| Approach | Result |
|---|---|
| Just add `version=2` to the API call | Fails with `no active sessions` because there's no session (gRPC) |
| Implement the session myself | Pulls in dozens of dependencies |
| **Put a single buildx binary in the Naru image** | Same BuildKit as local. Picked this |

buildx gets the build bundle over stdin, doesn't inherit Naru's environment variables, and gets a config folder that's created fresh and deleted for every build.

I stepped on something fun here. buildx looks at the **first 1024 bytes** of stdin to tell whether it's a tar or a Dockerfile. But if the first file name in the bundle was long or in Korean, the first entry didn't finish within those bytes, and it read the whole bundle as a Dockerfile. So I made the bundle always start with a short entry (`./`). I'd never have found this without actually trying a repository with Korean file names.

## Decision 5. Only look at other people's containers

Next I decided to show containers Naru didn't start in the admin UI too. But, true to the interface name, it only **finds** them.

```go
// Find other containers on this server that Naru didn't start. Look only. Never stop or delete them.
type ContainerFinder interface {
	Others(ctx) ([]model.OtherContainer, error)   // grouped by compose bundle, sorted by name
	Choices(ctx) ([]string, error)                // "name:port" suggestions for the external connection field
	Seed(ctx, name string) (model.ContainerSeed, error)
}
```

The home screen shows "other containers on this server" grouped by compose bundle, and running rows have an [Attach address] button that opens the external connection screen pre-filled with `name:port`.

I built the other direction too. A feature that attaches apps Naru starts to **other networks as well**. Before starting the new container, it attaches it to the listed networks with the same alias. That way, an app that needs to reach a DB inside another compose bundle can also be deployed with Naru.

I learned something in the lab. Docker **accepts attaching a not-yet-started container to a network that doesn't exist**, and only fails at start. So before creating, I check that the network exists first, and if it doesn't, fail with that network's name. Even then, whatever was running stays as it was.

## Decision 6. Take over "only after the new one responds"

Last is [Move to repository]. It's a feature that takes over a container started some other way as a Naru repository service. That way, pushing deploys it and webhooks get hooked up.

The first approach that came to mind was changing the current service's kind in place. But if the build fails, the state to roll back to gets complicated. So I decided to **build the new one alongside without changing anything**, and hand over only when the new one definitely works.

```go
// Move one service's addresses and web server settings to another service in one go.
// Called by the deployer when a takeover succeeds.
type DomainMover interface {
	Move(ctx, from, to model.ServiceID) (moved int, err error)
}
```

```
seed = ContainerFinder.Seed(name)        // port, volumes, networks, env var "names"
fill the new repository service screen with seed
  → deploy the new service
  → does the new one respond?
       yes: DomainMover.Move(old → new)    // addresses + web server settings in one transaction
            reconcile web server
       no:  nothing changes. The old one keeps responding
the old container is never stopped, either way
```

I was careful about a few things when filling in the screen too.

- **The repository URL is not filled in.** Even if the image label has a URL, it's only shown as a hint. If someone else built the image, that URL is someone else's repository.
- It warns up front that **named volumes are not moved**. Only host-path volumes are carried over as-is.
- **Environment variables are shown by name only** for you to pick. The picked values are read directly from Docker inside the server and stored as secrets. The values never pass through the screen, a URL, or a log, not even once.

In the lab, I tried moving a compose bundle (web + a DB on its own network) to a repository that deliberately fails. When the build failed, the old container kept responding at the address. After fixing the repository and redeploying, the same address moved over to the new app, it reached the DB, and the env var, volume, and header settings were all intact. The values didn't show up anywhere, not in the UI, the deploy history, or the server logs, and the original compose containers kept running the whole time.

## Knowing about a container isn't the same as touching it

Boiled down, here's what that month was.

```
reach     → the web server goes to them (don't move other people's containers)
look      → only find them (never stop or delete)
take over → only after the new one responds (never stop the old one)
```

All three were ways to do as much as possible while keeping to "don't touch other people's containers." In post 1 I said NPM was inconvenient because it didn't know Docker, and this is when I learned that knowing about something and carelessly touching it are different problems.

## Next post

The next post is about **logs and monitoring**. How to keep logs from filling up the disk, how to keep old logs around even when deployments change, and recording server resources to show them as graphs.
