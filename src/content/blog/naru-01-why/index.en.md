---
title: "Naru 1. An Nginx Proxy Manager Alternative: Why I Built My Own Reverse Proxy"
description: "What bothered me using Nginx Proxy Manager (NPM): it doesn't know Docker networks, so every container needed manual work, and deployment, logs, and outage alerts were all separate. So I decided to build my own reverse proxy and deployment tool."
pubDate: 2026-07-20
tags: [naru, docker, nginx-proxy-manager]
---

I used **Nginx Proxy Manager**, NPM for short, happily for quite a while. (Not npm, the node package manager.) But as my services grew, I kept having to attach each container to the same Docker network as NPM, and deployment, logs, and outage alerts were still separate. So I started building **Naru**, a tool where the proxy knows the containers directly and also handles deployment, logs, and monitoring.

This series is a record, in order, of what I thought through while building Naru. This first post is about how it started.

## NPM does nginx config through a web UI

When you run several services on a server, it usually ends up like this. The blog on port 3000, a side project API on 8080, some dashboard on 9000. But you can't have people come in through `blog.example.com:3000`, so you put a reverse proxy in front and have it split traffic: "requests for this domain go to this port."

Normally you do this with nginx config files. Every time you add a domain, you write a `server { ... }` block, get a certificate with certbot, set up a renewal cron, and if you get the config syntax wrong nginx won't start. It's fine with one or two, but as services grow it gets pretty tedious.

NPM does this for you in a **web UI**.

![Nginx Proxy Manager dashboard](https://raw.githubusercontent.com/NginxProxyManager/nginx-proxy-manager/develop/docs/src/public/screenshots/light/03_dashboard.png)

When you log in, you see the counts of proxy hosts, redirects, streams, and 404 hosts at a glance like this,

![Proxy host list](https://raw.githubusercontent.com/NginxProxyManager/nginx-proxy-manager/develop/docs/src/public/screenshots/light/04_proxy-hosts.png)

and to add a domain, you just fill in this one dialog. The domain name, the address and port to forward to, and whether to use websockets.

![Adding a proxy host](https://raw.githubusercontent.com/NginxProxyManager/nginx-proxy-manager/develop/docs/src/public/screenshots/light/13_add-proxy_host.png)

In the SSL tab you can get a Let's Encrypt certificate with one button, and it renews them on its own. There's even a screen that collects just the certificates.

![Certificate list](https://raw.githubusercontent.com/NginxProxyManager/nginx-proxy-manager/develop/docs/src/public/screenshots/light/09_certificates.png)

<small>Screenshot source: [Nginx Proxy Manager](https://github.com/NginxProxyManager/nginx-proxy-manager) official docs (MIT)</small>

Installing it takes just one docker compose file. The first time you use it, it's the kind of tool that makes you think, "Why didn't I know about this sooner?" It really was much easier for me than when I was editing nginx config files by hand.

## NPM doesn't know about Docker networks

The problems started as my services grew.

NPM is **a proxy sitting alone inside its own container**. It runs on Docker, but it doesn't know Docker. It doesn't hold `docker.sock`, so it doesn't know which containers are running on the server or which networks they're attached to. It just sends requests to the address and port I typed in.

So to forward by container name, that container has to be on the **same Docker network** as NPM. But NPM is attached to one bridge network, and my services each come up from their own compose file with their own network. Every time I added a new service, I had to repeat this:

1. add the NPM network as external to that service's compose file,
2. bring it up again,
3. go to the NPM UI and enter the container name and port.

Or open the port on the host and forward to the host IP. Both work, but every one of them is a hassle.

Honestly, at first I just lived with it. It was annoying, but it worked. I opened ports on the host and kept a note of which service used which port.

But other gaps kept showing up too.

- **Deployment is still manual.** NPM stops at attaching a domain. When I changed code, I had to go into the server and do `git pull`, `docker build`, and restart the container myself.
- **To see logs, I go into the server again.** To see what requests came in or why an app died, I ended up SSHing in and typing `docker logs`.
- **I don't know when a container dies.** The proxy just returns a 502, and I only found out when someone said, "The site won't load."

## The proxy should just know the containers

At some point this thought hit me.

> If the proxy has to send requests to containers anyway, why not just have the proxy know the containers directly?

If the proxy holds `docker.sock`, it can know where containers are and attach itself to their networks directly. If it knows containers, it can start them too, and if it can start them, it can rebuild and swap them in when I push to GitHub. On top of that, collect and show the logs, and tell me when something dies.

So, **NPM with deployment, logs, and monitoring on top**. That was the tool I wanted. In July 2026, I started the project.

## I threw out the first design in a week and switched to containers

I'll confess the first commit was pretty different from what it is now. The first name was **Shelf**, and I was trying to build "a framework that lets you make the small apps you run on your own server as modules." You'd define a module with four files (`manifest.json`, `schema.ts`, `logic.ts`, `pages/`), and the framework would handle the DB, routing, and auth.

I deleted the whole thing within a week. Looking back, it was obvious. What I wanted to put on my server were apps that already existed, and they all had different languages, frameworks, and DBs. I was never going to rewrite them to fit my module rules. What bothered me was the proxy, certificates, ports, and deployment, and a module framework solved none of those.

So I changed the unit to the **container**, and kept just one requirement for apps.

> There's a `Dockerfile` at the repository root, and it serves HTTP on a single port.

Language and DB don't matter. In return, Shelf does the rest.

```
What I provide            What Shelf does
─────────────            ─────────────────────────────────
A Git repository          git pull → docker build → run
with a Dockerfile         redeploy via webhook on push
(or a Docker image)       route by domain on 80/443
                          issue and renew Let's Encrypt certs
                          container status, logs, restart
```

In the first week, webhook deployment, admin login, tokens for private repositories, and rolling back to a previous deployment all went in.

## I decided the admin account equals root

Holding `docker.sock` effectively means holding the server. Through that socket you can create and delete every container on the host.

So from the start I made it firm that **the admin account is equivalent to root**. Instead of building fine-grained permissions, the premise is that it's just me on my server, or I only give accounts to people I'd trust with the server. That's still the case today.

## Three months later, I renamed Shelf to Naru

About three months later, when I switched the proxy engine to Caddy and rewrote it in Go, I also renamed it to **Naru**. Naru means a ferry landing: I named it as the place where requests arrive and cross over to each service, and where new versions come in and dock. I'll talk about that separately later.

## Next post

The next post is about **the proxy and HTTPS**. I'll write about getting a certificate for each domain, wildcard certificates and DNS-01 validation, and automatically registering the admin UI itself behind the proxy.
