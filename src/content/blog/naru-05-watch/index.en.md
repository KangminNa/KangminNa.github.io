---
title: "Naru 5. Webhook Alerts When a Docker Container Dies, and a Dashboard That Took 2 Seconds"
description: "How I set up Discord and Slack webhook alerts for container crashes, recoveries, and failed deploys, why the dashboard's Memory number wasn't server memory, and how I fixed a page that took 2 seconds to load."
pubDate: 2026-08-31
tags: [naru, monitoring, performance]
---

When a Docker container died, the proxy just returned a 502, and I only found out when someone said "the site won't load." On August 30 and 31, I made apps send a webhook alert only when their state changes, once when they go down and once when they recover. Showing server resources had slowed the resource page request to 2,000ms, and I got it down to 1ms.

One of the things that bugged me about NPM back in [post 1](/en/blog/naru-01-why/) was exactly this: "I don't know when a container dies." Add a command to recover a forgotten password and building from a repository subfolder, and those two days went into the **things you only see once you're running it**.

## I had to open the dashboard to know an app had died

The first line of that day's commit message says exactly this.

> Even when an app died, I could only find out by opening the dashboard.

The "deploy failure alerts" item in the feature list (SPEC) had also been sitting at ❌ the whole time.

The monitoring itself isn't hard. You just check container state every 60 seconds. The hard part was **when to alert**. If you get "it's down" every minute while it's down, you'll read the first few, and after that you'll just turn the alerts off.

So I made it alert **only when the state changes**.

```
running → crashed   app down       1 alert
crashed → crashed   (do nothing)
crashed → running   app recovered  1 recovery
```

I added two exceptions. An app I stopped myself from the UI isn't dead, so it stays quiet. And an app that's **already dead** when Shelf starts gets an alert at that point.

That second exception wasn't there at first. I'd added a rule that "the first observed state doesn't trigger an alert," but that meant an app that died while Shelf was restarting would slip by silently forever. I caught it while testing in a real environment, and left this in the commit.

> The first implementation missed apps that were already dead because of the "don't alert on first observation" rule. Caught it during real-environment verification, fixed the rule, and nailed it down with a regression test.

I built only one alert channel: webhooks. It POSTs JSON, adds an HMAC signature if there's a secret, and cuts off if there's no answer within 10 seconds. You can paste a Discord or Slack webhook URL straight in, so there was no need to build multiple channel types. I started with four events: app down, app recovered, deploy failed, and certificate renewal failed.

To check the alerts actually arrived, I spun up a server to receive them. Killing the app with `docker kill` produced 1 alert, bringing it back with `docker start` produced 1 recovery. They didn't repeat.

## The dashboard's "Memory" wasn't server memory

That same day, looking at the resource display, I found something embarrassing. The number labeled "Memory" on the dashboard wasn't server memory but **the memory used by the single Shelf (Node) process**. How busy the server was didn't show up anywhere.

So I split it up properly.

- **Server**: CPU usage, load, memory, disk, uptime
- **Per app**: CPU and memory for each container (`docker stats`)

Memory is read from `/proc/meminfo`, and I decided not to guess at values it can't read, just leave them blank. A blank is better than a wrong number. I also checked that reading it from inside a container gives the host's values.

## I cut the 2-second resource page down to 1ms

After adding it, I measured, and a single resource page request took **2,000ms**. The page refreshes every 5 seconds, so docker commands were basically running nonstop.

The culprit was `docker stats --no-stream`. That one command takes over a second, and I was calling it **the moment a request came in**. Every time the page opened, it asked docker "how much is everyone using right now?" and waited for the answer.

The fix was simple. Do the asking ahead of time in the background, and have the page show only the last answer it got.

```ts
export class UsageSampler {
  private sample = new Map<string, { cpu: number | null; memory: number | null }>()

  async refresh(): Promise<void> {
    this.sample = await this.docker.stats('shelf-')
  }

  of(containerName: string) {
    return this.sample.get(containerName) ?? { cpu: null, memory: null }
  }
}
```

`refresh()` runs in the background every 60 seconds, and page requests just pull the stored value with `of()`. While I was at it, I fixed two more similar spots.

| What | Before | After |
|---|---|---|
| Resource page request | 2,000ms | 1ms |
| App status lookup (8 apps, `docker inspect` batched into one call) | 191ms | 80ms |
| Admin UI first page (removed reading the app list twice) | 158ms | 21ms |

I didn't touch the proxy. I measured it too, and at 2,876 requests per second with a 0.35ms average, it already wasn't a bottleneck. The idea was to fix only the slow parts.

But I introduced a bug while fixing things. `docker inspect` ends with an error if even one nonexistent container is mixed in, and when that happened I was throwing away the results it had already read. So **apps that were running fine showed up as stopped**. I fixed it to keep whatever it did read and added two regression tests.

## I made password recovery work only from the server shell

Up to this point, there was no way at all to recover if you forgot the admin password. So I made a command that only works from the server shell.

```
npm run admin list                              list accounts
npm run admin passwd <username> <new password>  change password
npm run admin reset                             delete all accounts → initial setup screen opens again
```

I deliberately didn't expose this over the web. If the recovery path is on the web, that's a hole to break in through. Anyone who can get into the server can do anything anyway, so I made it work only there. Changing a password also ends all sessions logged in to that account.

## I let the Dockerfile live in a repository subfolder

On the 31st I added one small but useful feature. Until then, the Dockerfile had to be at the **top level** of the repository. I wrote this in the commit.

> To deploy this repository's site/ with Shelf I had to create a separate repository, and anyone using a structure like apps/web was completely blocked.

A monorepo-style structure like `apps/web/Dockerfile` just couldn't be deployed. I made the build path configurable per app, and if it's empty, it builds from the top level like before. Paths pointing outside the repository are rejected, and if the Dockerfile can't be found, it tells you where it looked.

```
Dockerfile not found in "apps/nope"
```

I did a real deploy from a repository with different Dockerfiles at the top level and in `site/`, and confirmed the `site/` content came up. Thanks to this, Shelf could deploy its own intro page while keeping it in the same repository.

## Password changes finally moved into the UI in v2

Password recovery got solved with a shell command, but I still had to SSH into the server. Later, when I wrote the v2 design doc, I put this line in the "inconveniences I actually ran into" table.

> Forgot the password **twice**, and had to SSH in each time

So v2 took "you shouldn't have to log into the server" as a principle and put password changes in the settings page. Monitoring and alerts also expanded in v2 to cover losing the connection to the web server or Docker, and certificates nearing expiry.

## Next post

That wraps up the story of v1, built in Node. The next post is about switching **the web server engine to Caddy**. I'll write about why I let go of the proxy and certificate management I'd worked so hard on since [post 2](/en/blog/naru-02-proxy-https/), and handed that job to Caddy instead.
