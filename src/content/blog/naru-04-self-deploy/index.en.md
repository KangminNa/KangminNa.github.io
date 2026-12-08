---
title: "Naru 4. A Deploy Tool That Redeploys Itself on git push, and the Docker Network Problem"
description: "How I made a deploy tool redeploy itself when it receives a push, and how I fixed the Docker network and container-name communication problems that blew up on the production server the same day."
pubDate: 2026-08-17T18:00:00+09:00
tags: [naru, docker, ci-cd]
---

Shelf redeploys apps with a single push. But funnily enough, when I changed **Shelf itself**, I still had to log into the server and type `git pull` and `docker compose up --build` by hand. On August 17 I had Shelf start a small helper container, so it redeploys itself when it receives a push.

That afternoon, while getting it onto the production server, I ran head-on into the **network problem** I grumbled about in [post 1](/en/blog/naru-01-why/). I solved it by putting every container on one Docker network and calling them by container name. That approach carried all the way into v2.

## You can't swap out the boat you're standing in

Shelf runs inside a container. When it rebuilds with new code, that container has to be replaced with a new one. The problem is that if the Shelf process does this itself, the process doing the replacing disappears midway through. Kind of like sawing off the branch you're sitting on.

So I decided to **hand the job to someone next to it**. Shelf uses the Docker socket to start a small helper container from the `docker:cli` image, and that helper does the actual redeploy. The helper isn't Shelf's child but a sibling container, so even when Shelf goes down, it survives on its own and finishes the job.

This is everything the helper does.

```ts
private rebuildScript(config: SelfDeployConfig): string {
  return [
    `sleep ${SelfDeployer.RESPONSE_GRACE_SECONDS}`,
    `cd /repo`,
    `git fetch origin ${config.branch}`,
    `git reset --hard origin/${config.branch}`,
    `docker compose -p ${config.composeProject} up -d --build`,
  ].join(' && ')
}
```

The 3-second sleep at the start gives time to send a "got it" response back to the webhook. If it restarts right away, GitHub never gets a response and logs it as a failure. After that, it's exactly the sequence I used to do by hand. Sync the repository to the branch, bring it back up with compose.

I kept the conditions for turning it on strict. It only works when `SELF_DEPLOY_SECRET` is set, it verifies the GitHub signature (HMAC-SHA256), and it only acts on pushes to the specified branch. The webhook doesn't open its own port either. Like the admin UI last time, it's received over HTTPS at `hooks.<domain>` behind the proxy.

## Going around through host ports broke on the production server

After putting self-deploy on the production server, the way the proxy reached apps caused one problem after another.

Up to then, the setup was like this. Apps published a host port, and the proxy inside its container took a detour through `host.docker.internal` or `127.0.0.1` to reach the app. The very same "just open a port and send traffic to the host IP" approach from my NPM days in post 1. I wrote down three cases where this workaround breaks in a commit.

1. If the app doesn't publish a host port, it can't be reached at all.
2. Since Shelf is inside a container, `127.0.0.1` isn't the app but Shelf itself.
3. Calling by container name fails with `EAI_AGAIN` (name not found) because they're on different networks.

So I was hitting the exact same annoying problem from using NPM, in my own tool.

## Put them on the same network and call by name

The fix was simple. Shelf and all app containers share one Docker network called `shelf-net`, and the proxy calls apps by **container name and container port**.

```
Before  proxy → host.docker.internal:<host port>  (detour via published port) → app
After   proxy → shelf-<app name>:<container port>  (by name on the same network) → app
```

With this working, I no longer had to pick a host port for each app. No more jotting ports down in a notepad so they wouldn't collide. Host ports became an optional setting, only for when you really want to expose something directly to the outside. The admin UI and webhook ports are bound only to `127.0.0.1`, so from outside you can only get in through the proxy.

With NPM, I'd have had to edit the compose file for each service to do this, but Shelf holds `docker.sock`, so it attaches to the network on its own at deploy time. This was the first moment that "couldn't the proxy just know about the containers directly?" from post 1 actually paid off.

I tested it with Shelf actually running as a container. I deployed an app with no ports published, pointed the proxy target at `shelf-nettest:80`, and got a 200 response.

## On startup, I attached the old containers to shelf-net too

Right after the fix, the next problem showed up. App containers created before the network change were still on the default bridge, so they kept throwing `EAI_AGAIN` until I redeployed each one.

So I made Shelf find every container starting with `shelf-` on startup and attach it to `shelf-net`.

```ts
async attachExistingContainers(): Promise<void> {
  await this.prepareNetwork()
  const containers = await this.docker.listContainers('shelf-')
  for (const name of containers) {
    await this.docker.connectNetwork(SHELF_NETWORK, name)
  }
}
```

After restarting Shelf, I confirmed the old containers were attached to both networks, `bridge` and `shelf-net`.

## Four more things broke where roles weren't defined

It was one of those days where fixing one thing turns up another. I fixed four more things that same afternoon.

**The network had two owners.** At first, Shelf created `shelf-net` itself on startup, but then compose refused to start, saying "I didn't create this network." Scarier still, during that time container replacement was silently failing, so **the old image kept running**. That was why nothing changed no matter what I fixed. So I settled it: compose creates the network, and Shelf only uses it. Declaring it `external` was another option, but that fails right away on first boot when the network doesn't exist yet, so I dropped it.

**Conflicts on every `git pull`.** Production settings were written directly in `docker-compose.yml`, so every pull hit a conflict. I moved the settings to `.env` and had compose read from it.

**Orphaned proxy hosts.** When you deleted an app or changed its domain, the old proxy host stayed behind pointing at a container that no longer existed. I tied hosts created by a deploy to that app, so redeploying cleans up the old host and deleting the app deletes it too.

**The Host header was being overwritten.** The proxy was rewriting the `Host` header to the upstream address, and Portainer, which compares Origin and Host, answered every API call with `origin invalid`. I changed it to pass the original domain through as-is, like nginx does by default.

That evening I wrote in the HISTORY doc that these failures were "gaps from **undefined responsibility**, not coding mistakes." This was the day that led to making the docs and tests in [post 3](/en/blog/naru-03-structure/). I also added one line to my verification principles.

> First check that the image is actually the new code. If the rebuild fails silently, the old code keeps running no matter what you fix.

## Self-redeploy went away, the network approach stayed

Funnily enough, this self-redeploy feature I put so much work into didn't make it to v2. The v1-to-v2 migration doc has a step telling you to delete the `/hooks/self` webhook on GitHub, and says "v2 has no self-update feature." Today, Naru gets updated by running `git pull` on the server and bringing it back up with compose.

On the other hand, **putting everything on the same network and calling by container name**, along with the rule of taking over `shelf-` containers on startup, carried over all the way to v2. The problems that blew up one after another that afternoon ended up building a frame that lasted.

## Next post

The next post is about **monitoring, alerts, and a slow dashboard**. It's about solving "I don't know when a container dies" from post 1. Monitoring that sends a webhook when an app dies, showing host and app resource usage, tracking down why the dashboard took 2 seconds and getting it to 1ms, a recovery path for when you forget your password, and building from a monorepo subfolder.
