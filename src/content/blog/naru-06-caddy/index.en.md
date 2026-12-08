---
title: "Naru 6. Why I Replaced My Homemade Reverse Proxy with Caddy"
description: "Why I set aside the proxy I built myself and chose Caddy as the web server engine. A design that applies the whole config at once through the admin socket, plus the pros, cons, and Caddyfile lessons I learned by actually running Caddy."
pubDate: 2026-10-04
tags: [naru, caddy, reverse-proxy]
---

In v1, Shelf's admin UI and web server were one piece, so a single bug in the admin UI code could take down every site on the server along with it. So I decided to switch the web server engine to Caddy and split the work: Caddy takes the traffic, and Shelf decides what goes where. This is the story of letting go of the certificate feature I spent three days building in [post 2](/en/blog/naru-02-proxy-https/) and the proxy I struggled to fix in [post 4](/en/blog/naru-04-self-deploy/).

By then I'd used the v1 I built up to [post 5](/en/blog/naru-05-watch/) on the production server for almost two months. Over two days, October 3 and 4, I didn't change a single line of code. I made three commits, and they were **only design docs**. A proposal to switch the web server engine to Caddy, a usability analysis I wrote after actually using Caddy, and one sentence rewriting what Shelf is.

## A web server that was only forwarding

Up to that point, Shelf was a homemade proxy holding ports 80/443 directly. I started the design doc like this.

> So far, Shelf has focused on "managing through the web" and has barely dealt with the features and performance of a web server.

I'd cared so much about making things easy to handle in the UI that, as an actual web server, it did little more than take requests and pass them on. Once I put it in a table, the gap was clear.

| | Homemade proxy | Caddy |
|---|---|---|
| Protocols | HTTP/1.1 only | HTTP/1.1 · HTTP/2 · HTTP/3 |
| Routing by | Domain name only | Domain · path · header · IP |
| Headers · compression · cache | HSTS only | Anything you want |
| Certificates | Click to issue in the UI | Automatic once a domain appears |
| If Shelf dies | Every site dies with it | Sites keep running |

The last row was the scariest. A single bug in the admin UI code could crash the process, and then **every site** on the server would go down with it. That was the cost of the admin tool and the web server being one body.

## Caddy takes the traffic, Shelf owns the config

So I decided to separate them. Caddy takes the real traffic, and Shelf only decides "what goes where" and hands that to Caddy.

```
Internet ─▶ :80 / :443 ─▶ [ caddy ] ── shelf-net ──▶ app containers
                          ▲
                admin socket (unix)
                          │
                     [ shelf ]  DB (desired state) ──render──▶ POST /load
```

I set two principles here.

**The single source of truth for config is the Shelf DB.** When something changes, the entire Caddy config is rendered from scratch and swapped in as a whole. No patching just parts of it. If you keep making small edits, sooner or later the DB and Caddy start saying different things.

**Sites stay up even if Shelf dies.** Caddy remembers the last config it received and keeps serving on its own. When Shelf comes back, it just renders the config again and syncs up.

I also wrote down what I decided not to do. Keeping the old proxy and Caddy side by side behind a switch — dropped, because I'd have to maintain two of everything. If I need to roll back, I can just go back to the old image. Editing the whole Caddyfile in the UI — also dropped, because changes made in the UI and changes made in text would overwrite each other. There had to be one source.

## Running Caddy myself turned up a way to lose control of it

If I only wrote a proposal and moved on, I was sure it would bite me later. So I ran Caddy v2.11.6 in local Docker and tried things one by one. Along the way I found something pretty scary.

> Apply a config without admin socket settings → accepted with 200 → control lost immediately → not recovered even after restart

In plain words: if you send Caddy a config and forget the admin API settings, Caddy says "Sure, got it" and accepts it with a 200. But at that moment the admin API moves somewhere else, and Shelf can no longer talk to Caddy. On top of that, Caddy saves that config, so **it doesn't come back even after a restart.** The scariest part was that traffic keeps flowing fine, so on the surface nothing looks wrong.

So I made "every config we send always includes the admin socket settings" a must-keep rule. It's always included when rendering the config, checked once more right before sending, and nailed down with tests.

One more thing: I only learned by seeing it myself that if you bundle `:80` and `:443` into one server config, Caddy doesn't redirect HTTP to HTTPS and just answers over HTTP. So I split them and decided Shelf would render the HTTPS redirect itself.

From what I verified hands-on, I set six must-keep rules. Things like: open the admin API only on a unix socket, redirect to HTTPS only when a certificate exists, and never put secrets in the Caddy config.

## Great for the first 10 minutes, stuck after a few months

The next day, I tried the things people commonly do with a web server, this time with Caddy, and wrote a separate usability analysis. The conclusion was one line.

> Caddy is overwhelmingly good for the first 10 minutes, and gets stuck after a few months of operation.

The first 10 minutes really were good. I didn't write a single line of certificate config and it went off to issue one on its own. A Caddyfile for two sites was done in 17 lines (the same thing in JSON is 145 lines). If you make a typo, it points to the file and even the line number. What I spent three days building in post 2, Caddy was doing by default.

But when I tried it assuming long-term use, I could see where it gets stuck.

- Config changed through the admin API disappears **without any warning** after a single Caddyfile `reload`.
- Even if you write directives in the order `reverse_proxy → redir → respond`, they actually run as `redir → respond → reverse_proxy`. The order you write is not the order they run.
- You can't list certificates through the admin API, and if issuance fails it only shows up in the logs.
- The default image has no DNS provider plugins at all.
- Caddy doesn't know when containers start and stop.

That last line is exactly what I said about NPM in [post 1](/en/blog/naru-01-why/). **Even a good proxy doesn't know Docker.** So it came together: leave what Caddy does well to Caddy, and let Shelf fill in where it gets stuck.

## Advanced settings in Caddyfile

This analysis changed one part of the design. I'd originally planned to take each service's "advanced settings" field as Caddy JSON, but I decided to take it in **Caddyfile syntax** instead.

Caddy has a feature that converts a Caddyfile to JSON (`POST /adapt`), so Shelf doesn't need to parse the syntax itself. And you can copy and paste Caddyfile examples floating around the internet as they are. Much more human than asking someone to write 145 lines of JSON. A pasted snippet goes only inside that service's slot, and if Caddy rejects it, it isn't saved.

I also left these lines in the doc's "things not to break" list: automatic HTTPS is the default and turning it off is the exception; don't invent a new config syntax just for Shelf.

## Shelf is now my server's web server

The third commit changed only the doc's first sentence.

```
Before: Shelf is not a web server, but a tool for handling a web server through the web.
After:  Shelf is my server's web server. From deployment to domains, certificates,
        and monitoring, it manages the services on the server.
```

It looks like a small difference, but for me it was a pretty big change. From "a tool that handles a web server" to "the web server itself." Inside, it's split into the side that manages (Shelf) and the side that works (Caddy), but to the person using it, it should look like just one web server. Apps can keep their code and Dockerfile as they are, and Caddy, standing in front, takes care of HTTPS, HTTP/2·3, compression, and security headers.

At first I planned to do this work step by step on top of the existing Node code. But in the next design doc, written the same day, the job got much bigger.

## Next post

The next post is **From Node to Go, from Shelf to Naru**. Since I was swapping the engine anyway, I rebuilt the whole thing in Go, and used eleven real pain points from two months of use to regroup the features and UI around a single "service." That's also when the name changed to Naru.
